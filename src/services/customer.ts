import { DataSource, Repository } from 'typeorm';
import { Customer } from '../models/customer';
import logger from '../lib/logger';

export class CustomerService {
  private readonly customerRepo: Repository<Customer>;

  constructor(private readonly dataSource: DataSource) {
    this.customerRepo = dataSource.getRepository(Customer);
  }

  async findByWhatsAppNumber(whatsappNumber: string): Promise<Customer | null> {
    try {
      return await this.customerRepo.findOne({
        where: { whatsapp_number: whatsappNumber },
        relations: ['addresses'],
      });
    } catch (error) {
      logger.error('Error finding customer by WhatsApp number', {
        error,
        whatsappNumber,
      });
      throw error;
    }
  }

  async createCustomer(whatsappNumber: string, displayName?: string): Promise<Customer> {
    try {
      const customer = this.customerRepo.create({
        whatsapp_number: whatsappNumber,
        display_name: displayName,
      });
      return await this.customerRepo.save(customer);
    } catch (error) {
      logger.error('Error creating customer', { error, whatsappNumber });
      throw error;
    }
  }

  async updateCustomer(id: string, data: Partial<Customer>): Promise<Customer> {
    try {
      await this.customerRepo.update(id, data);
      const customer = await this.customerRepo.findOne({
        where: { id },
        relations: ['addresses'],
      });
      if (!customer) {
        throw new Error('Customer not found after update');
      }
      return customer;
    } catch (error) {
      logger.error('Error updating customer', { error, customerId: id });
      throw error;
    }
  }

  async setDefaultAddress(customerId: string, addressId: string): Promise<Customer> {
    try {
      const customer = await this.customerRepo.findOne({
        where: { id: customerId },
        relations: ['addresses'],
      });

      if (!customer) {
        throw new Error('Customer not found');
      }

      if (!customer.addresses?.some(a => a.id === addressId)) {
        throw new Error('Address does not belong to customer');
      }

      customer.default_address_id = addressId;
      return await this.customerRepo.save(customer);
    } catch (error) {
      logger.error('Error setting default address', {
        error,
        customerId,
        addressId,
      });
      throw error;
    }
  }

  async getActiveCustomers(): Promise<Customer[]> {
    try {
      return await this.customerRepo.find({
        where: { active: true },
        relations: ['addresses'],
        order: { created_at: 'DESC' },
      });
    } catch (error) {
      logger.error('Error getting active customers', { error });
      throw error;
    }
  }
}