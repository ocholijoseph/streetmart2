import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Order } from './order';

export enum DeliveryStatus {
  ASSIGNED = 'assigned',
  ENROUTE = 'enroute',
  ARRIVING = 'arriving',
  DELIVERED = 'delivered',
  FAILED = 'failed',
}

@Entity('deliveries')
export class Delivery {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('uuid')
  order_id!: string;

  @Column('varchar', { length: 50 })
  zone_id!: string;

  @Column('uuid', { nullable: true })
  driver_id?: string;

  @Column('timestamp', { nullable: true })
  eta?: Date;

  @Column({
    type: 'enum',
    enum: DeliveryStatus,
    default: DeliveryStatus.ASSIGNED
  })
  status!: DeliveryStatus;

  @Column('varchar', { length: 255, nullable: true })
  proof_photo_url?: string;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @OneToOne(() => Order, order => order.delivery)
  @JoinColumn({ name: 'order_id' })
  order!: Order;
}
