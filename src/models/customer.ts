import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Order } from './order';
import { Address } from './address';

@Entity('customers')
export class Customer {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('varchar', { length: 20 })
  whatsapp_number!: string;

  @Column('varchar', { length: 255, nullable: true })
  display_name?: string;

  @Column('uuid', { nullable: true })
  default_address_id?: string;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @OneToMany(() => Order, order => order.customer)
  orders?: Order[];

  @OneToMany(() => Address, address => address.customer)
  addresses?: Address[];
}
