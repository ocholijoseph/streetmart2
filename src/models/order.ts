import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Customer } from './customer';
import { OrderItem } from './order-item';
import { Payment } from './payment';
import { Delivery } from './delivery';
import { Address } from './address';

export enum OrderStatus {
  DRAFT = 'draft',
  PENDING_PAYMENT = 'pending_payment',
  PAYMENT_VERIFIED = 'payment_verified',
  PREPARING = 'preparing',
  READY_FOR_DELIVERY = 'ready_for_delivery',
  IN_DELIVERY = 'in_delivery',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('varchar', { length: 50 })
  order_number!: string;

  @Column('uuid')
  customer_id!: string;

  @Column('integer')
  subtotal_cents!: number;

  @Column('integer')
  transport_charge_cents!: number;

  @Column('integer')
  total_cents!: number;

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.DRAFT
  })
  status!: OrderStatus;

  @Column('jsonb', { nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @ManyToOne(() => Customer, customer => customer.orders)
  @JoinColumn({ name: 'customer_id' })
  customer!: Customer;

  @OneToMany(() => OrderItem, item => item.order)
  items!: OrderItem[];

  @OneToOne(() => Payment, payment => payment.order)
  payment?: Payment;

  @OneToOne(() => Delivery, delivery => delivery.order)
  delivery?: Delivery;

  @ManyToOne(() => Address)
  @JoinColumn({ name: 'address_id' })
  address!: Address;
}
