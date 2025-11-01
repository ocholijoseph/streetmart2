import { DeliveryService } from '../services/delivery';
import { WhatsAppClient } from '../lib/whatsapp';
import { formatDeliveryStatus } from '../lib/formatters/delivery';
import { DataSource } from 'typeorm';
import logger from '../lib/logger';

export class DeliveryCommandHandler {
  private readonly deliveryService: DeliveryService;
  private readonly whatsApp: WhatsAppClient;

  constructor(dataSource: DataSource, whatsApp: WhatsAppClient) {
    this.deliveryService = new DeliveryService(dataSource);
    this.whatsApp = whatsApp;
  }

  async handleDeliveryStatusCheck(orderId: string, whatsappNumber: string): Promise<void> {
    try {
      // Find delivery by order ID
      const delivery = await this.deliveryService.getDelivery(orderId);

      if (!delivery) {
        await this.whatsApp.sendText(
          whatsappNumber,
          'No delivery information found for this order.'
        );
        return;
      }

      // Format and send delivery status
      const statusMessage = formatDeliveryStatus(delivery);
      await this.whatsApp.sendText(whatsappNumber, statusMessage);

      logger.info('Delivery status check handled', {
        orderId,
        whatsappNumber,
        deliveryId: delivery.id,
      });
    } catch (error) {
      logger.error('Error handling delivery status check', {
        error,
        orderId,
        whatsappNumber,
      });

      // Send error message to customer
      await this.whatsApp.sendText(
        whatsappNumber,
        'Sorry, we could not retrieve the delivery status at this moment. Please try again in a few minutes.'
      );

      throw error;
    }
  }
}