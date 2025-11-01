import { DataSource, Repository, LessThan } from 'typeorm';
import { Product } from '../models/product';
import { Reservation, ReservationStatus } from '../models/reservation';
import { queues } from '../lib/queue';
import logger from '../lib/logger';

export class InventoryService {
  private productRepo: Repository<Product>;
  private reservationRepo: Repository<Reservation>;

  constructor(private dataSource: DataSource) {
    this.productRepo = dataSource.getRepository(Product);
    this.reservationRepo = dataSource.getRepository(Reservation);
  }

  async reserveStock(
    productId: string,
    orderId: string,
    quantity: number,
    expiresIn: number = 600000 // 10 minutes in milliseconds
  ): Promise<Reservation> {
    // Start transaction
    return this.dataSource.transaction(async (transactionalEntityManager) => {
      // Get product with lock
      const product = await transactionalEntityManager
        .createQueryBuilder(Product, 'product')
        .setLock('pessimistic_write')
        .where('id = :id', { id: productId })
        .getOne();

      if (!product) {
        throw new Error('Product not found');
      }

      // Check available stock
      if (product.stock < quantity) {
        throw new Error('Insufficient stock');
      }

      // Create reservation
      const reservation = new Reservation();
      reservation.product_id = productId;
      reservation.order_id = orderId;
      reservation.quantity = quantity;
      reservation.expires_at = new Date(Date.now() + expiresIn);
      reservation.status = ReservationStatus.PENDING;

      // Save reservation and update stock
      await transactionalEntityManager.save(Reservation, reservation);
      await transactionalEntityManager.update(Product, productId, {
        stock: () => `stock - ${quantity}`,
      });

      // Schedule expiration job
      await this.scheduleReservationExpiration(reservation);

      return reservation;
    });
  }

  async confirmReservation(reservationId: string): Promise<void> {
    await this.dataSource.transaction(async (transactionalEntityManager) => {
      const reservation = await transactionalEntityManager
        .createQueryBuilder(Reservation, 'reservation')
        .setLock('pessimistic_write')
        .where('id = :id', { id: reservationId })
        .getOne();

      if (!reservation) {
        throw new Error('Reservation not found');
      }

      if (reservation.status !== ReservationStatus.PENDING) {
        throw new Error(`Invalid reservation status: ${reservation.status}`);
      }

      reservation.status = ReservationStatus.CONFIRMED;
      await transactionalEntityManager.save(Reservation, reservation);
    });
  }

  async cancelReservation(reservationId: string): Promise<void> {
    await this.dataSource.transaction(async (transactionalEntityManager) => {
      const reservation = await transactionalEntityManager
        .createQueryBuilder(Reservation, 'reservation')
        .setLock('pessimistic_write')
        .where('id = :id', { id: reservationId })
        .getOne();

      if (!reservation) {
        throw new Error('Reservation not found');
      }

      if (reservation.status !== ReservationStatus.PENDING) {
        throw new Error(`Invalid reservation status: ${reservation.status}`);
      }

      // Update reservation status
      reservation.status = ReservationStatus.CANCELLED;
      await transactionalEntityManager.save(Reservation, reservation);

      // Return stock
      await transactionalEntityManager.update(Product, reservation.product_id, {
        stock: () => `stock + ${reservation.quantity}`,
      });
    });
  }

  private async scheduleReservationExpiration(reservation: Reservation): Promise<void> {
    await queues.inventory.add(
      'expire_reservation',
      { reservationId: reservation.id },
      {
        delay: reservation.expires_at.getTime() - Date.now(),
        removeOnComplete: true,
      }
    );
  }

  async processExpiredReservations(): Promise<void> {
    const expiredReservations = await this.reservationRepo.find({
      where: {
        status: ReservationStatus.PENDING,
        expires_at: LessThan(new Date()),
      },
    });

    for (const reservation of expiredReservations) {
      try {
        await this.cancelReservation(reservation.id);
        logger.info(`Expired reservation cancelled`, { reservationId: reservation.id });
      } catch (error) {
        logger.error(`Failed to cancel expired reservation`, {
          error,
          reservationId: reservation.id,
        });
      }
    }
  }

  async checkLowStock(threshold: number = 5): Promise<void> {
    const lowStockProducts = await this.productRepo.find({
      where: {
        stock: LessThan(threshold),
        active: true,
      },
    });

    for (const product of lowStockProducts) {
      await queues.inventory.add('notify_low_stock', {
        productId: product.id,
        name: product.name,
        currentStock: product.stock,
      });
    }
  }
}

// Export singleton instance
let inventoryService: InventoryService | null = null;

export const getInventoryService = (dataSource: DataSource): InventoryService => {
  if (!inventoryService) {
    inventoryService = new InventoryService(dataSource);
  }
  return inventoryService;
};