import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Order } from './order';

export enum PaymentStatus {
  PENDING = 'pending',
  VERIFIED = 'verified',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('uuid')
  order_id!: string;

  @Column('varchar', { length: 100 })
  reference_code!: string;

  @Column('integer')
  amount_cents!: number;

  @Column('jsonb', { nullable: true })
  metadata?: Record<string, any>;

  @Column({
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.PENDING
  })
  status!: PaymentStatus;

  @Column('timestamp', { nullable: true })
  verified_at?: Date;

  @CreateDateColumn()
  created_at!: Date;

  @OneToOne(() => Order, order => order.payment)
  @JoinColumn({ name: 'order_id' })
  order!: Order;
}
