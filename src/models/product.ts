import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column('varchar', { length: 50 })
  sku!: string;

  @Column('varchar', { length: 255 })
  name!: string;

  @Column('boolean', { default: true })
  active!: boolean;

  @Column('text', { nullable: true })
  description?: string;

  @Column('integer')
  price_cents!: number;

  @Column('varchar', { length: 100, nullable: true })
  category?: string;

  @Column('varchar', { length: 255, nullable: true })
  image_url?: string;

  @Column('integer')
  stock_level!: number;

  @Column('boolean', { default: true })
  is_active!: boolean;

  @Column('integer', { nullable: true })
  low_stock_threshold?: number;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
