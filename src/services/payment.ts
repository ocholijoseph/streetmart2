import { DataSource, Repository } from 'typeorm';
import { Payment, PaymentStatus } from '../models/payment';
import { encryptSensitiveData, decryptSensitiveData } from '../lib/encryption';
import { generatePaymentReference } from '../lib/payment-reference';
import logger from '../lib/logger';

export interface CreatePaymentInput {
  order_id: string;
  amount_cents: number;
  metadata?: Record<string, any>;
}

export interface VerifyPaymentInput {
  payment_id: string;
  reference_code: string;
  bank_transaction_id?: string;
  receipt_image_url?: string;
  metadata?: Record<string, any>;
}

export class PaymentService {
  private readonly paymentRepo: Repository<Payment>;

  constructor(private readonly dataSource: DataSource) {
    this.paymentRepo = dataSource.getRepository(Payment);
  }

  async createPayment(input: CreatePaymentInput): Promise<Payment> {
    return this.dataSource.transaction(async (transactionalEntityManager) => {
      try {
        const payment = new Payment();
        payment.order_id = input.order_id;
        payment.amount_cents = input.amount_cents;
        payment.status = PaymentStatus.PENDING;
        payment.reference_code = await this.generateReferenceCode();
        
        if (input.metadata) {
          payment.metadata = await encryptSensitiveData(input.metadata);
        }

        return await transactionalEntityManager.save(Payment, payment);
      } catch (error) {
        logger.error('Error creating payment', { error, input });
        throw error;
      }
    });
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<Payment> {
    return this.dataSource.transaction(async (transactionalEntityManager) => {
      try {
        const payment = await this.paymentRepo.findOne({
          where: {
            id: input.payment_id,
            reference_code: input.reference_code,
          },
        });

        if (!payment) {
          throw new Error('Payment not found');
        }

        if (payment.status !== PaymentStatus.PENDING) {
          throw new Error(`Payment already ${payment.status}`);
        }

        // Update payment status and metadata
        payment.status = PaymentStatus.VERIFIED;
        payment.verified_at = new Date();

        if (input.metadata) {
          payment.metadata = {
            ...payment.metadata,
            ...await encryptSensitiveData({
              bank_transaction_id: input.bank_transaction_id,
              receipt_image_url: input.receipt_image_url,
              ...input.metadata,
            }),
          };
        }

        await transactionalEntityManager.save(Payment, payment);

        // Return decrypted payment for immediate use
        if (payment.metadata) {
          payment.metadata = await decryptSensitiveData(payment.metadata);
        }

        return payment;
      } catch (error) {
        logger.error('Error verifying payment', { error, input });
        throw error;
      }
    });
  }

  async getPayment(id: string): Promise<Payment> {
    try {
      const payment = await this.paymentRepo.findOne({
        where: { id },
      });

      if (!payment) {
        throw new Error('Payment not found');
      }

      // Decrypt metadata if present
      if (payment.metadata) {
        payment.metadata = await decryptSensitiveData(payment.metadata);
      }

      return payment;
    } catch (error) {
      logger.error('Error retrieving payment', { error, paymentId: id });
      throw error;
    }
  }

  async refundPayment(id: string, reason: string): Promise<Payment> {
    return this.dataSource.transaction(async (transactionalEntityManager) => {
      try {
        const payment = await this.paymentRepo.findOne({
          where: { id },
        });

        if (!payment) {
          throw new Error('Payment not found');
        }

        if (payment.status !== PaymentStatus.VERIFIED) {
          throw new Error(`Cannot refund payment in status: ${payment.status}`);
        }

        // Update payment status and add refund metadata
        payment.status = PaymentStatus.REFUNDED;
        payment.metadata = {
          ...payment.metadata,
          ...await encryptSensitiveData({
            refund_reason: reason,
            refunded_at: new Date().toISOString(),
          }),
        };

        await transactionalEntityManager.save(Payment, payment);

        // Return decrypted payment
        payment.metadata = await decryptSensitiveData(payment.metadata);
        return payment;
      } catch (error) {
        logger.error('Error refunding payment', { error, paymentId: id });
        throw error;
      }
    });
  }

  private async generateReferenceCode(): Promise<string> {
    return generatePaymentReference();
  }
}