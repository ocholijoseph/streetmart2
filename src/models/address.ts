import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Customer } from './customer';

@Entity('addresses')
export class Address {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('uuid')
  customer_id!: string;

  @Column('text')
  raw_address!: string;

  @Column('varchar', { length: 50, nullable: true })
  zone_id?: string;

  @Column('decimal', { precision: 10, scale: 6, nullable: true })
  latitude?: number;

  @Column('decimal', { precision: 10, scale: 6, nullable: true })
  longitude?: number;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @ManyToOne(() => Customer, customer => customer.addresses)
  @JoinColumn({ name: 'customer_id' })
  customer!: Customer;
}
