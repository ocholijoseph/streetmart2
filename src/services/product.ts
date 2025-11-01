import { DataSource, Repository, Like, Between, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { Product } from '../models/product';
import { ProductSearchOptions, ProductSearchResult } from '../types/product';
import logger from '../lib/logger';

export class ProductService {
  private readonly productRepo: Repository<Product>;

  constructor(private readonly dataSource: DataSource) {
    this.productRepo = dataSource.getRepository(Product);
  }

  async findById(id: string): Promise<Product | null> {
    try {
      return await this.productRepo.findOne({ where: { id } });
    } catch (error) {
      logger.error('Error finding product by ID', { error, productId: id });
      throw error;
    }
  }

  async findByName(name: string): Promise<Product[]> {
    try {
      return await this.productRepo.find({
        where: {
          name: Like(`%${name}%`),
          active: true,
        },
        order: {
          name: 'ASC',
        },
      });
    } catch (error) {
      logger.error('Error finding products by name', { error, name });
      throw error;
    }
  }

  async findByCategory(category: string): Promise<Product[]> {
    try {
      return await this.productRepo.find({
        where: {
          category,
          active: true,
        },
        order: {
          name: 'ASC',
        },
      });
    } catch (error) {
      logger.error('Error finding products by category', { error, category });
      throw error;
    }
  }

  async search(options: ProductSearchOptions): Promise<ProductSearchResult> {
    try {
      const {
        query,
        category,
        minPrice,
        maxPrice,
        inStock,
        active = true,
        limit = 20,
        offset = 0,
      } = options;

      const queryBuilder = this.productRepo.createQueryBuilder('product')
        .where('product.active = :active', { active });

      if (query) {
        queryBuilder.andWhere(
          '(product.name ILIKE :query OR product.description ILIKE :query)',
          { query: `%${query}%` }
        );
      }

      if (category) {
        queryBuilder.andWhere('product.category = :category', { category });
      }

      if (minPrice !== undefined) {
        queryBuilder.andWhere('product.price_cents >= :minPrice', {
          minPrice: minPrice * 100,
        });
      }

      if (maxPrice !== undefined) {
        queryBuilder.andWhere('product.price_cents <= :maxPrice', {
          maxPrice: maxPrice * 100,
        });
      }

      if (inStock) {
        queryBuilder.andWhere('product.stock_level > 0');
      }

      // Get total count
      const total = await queryBuilder.getCount();

      // Add pagination
      queryBuilder
        .orderBy('product.name', 'ASC')
        .skip(offset)
        .take(limit + 1); // Get one extra to check if there are more

      const products = await queryBuilder.getMany();

      // Check if there are more results
      const hasMore = products.length > limit;
      if (hasMore) {
        products.pop(); // Remove the extra item
      }

      return {
        products,
        total,
        hasMore,
      };
    } catch (error) {
      logger.error('Error searching products', { error, options });
      throw error;
    }
  }

  async listCategories(): Promise<string[]> {
    try {
      const result = await this.productRepo
        .createQueryBuilder('product')
        .select('DISTINCT product.category', 'category')
        .where('product.active = :active', { active: true })
        .andWhere('product.category IS NOT NULL')
        .orderBy('category')
        .getRawMany();

      return result.map((row: any) => row.category);
    } catch (error) {
      logger.error('Error listing categories', { error });
      throw error;
    }
  }

  async listActive(page: number = 1, limit: number = 10): Promise<[Product[], number]> {
    try {
      return await this.productRepo.findAndCount({
        where: { active: true },
        order: { name: 'ASC' },
        take: limit,
        skip: (page - 1) * limit,
      });
    } catch (error) {
      logger.error('Error listing active products', { error, page, limit });
      throw error;
    }
  }

  async create(productData: Partial<Product>): Promise<Product> {
    try {
      const product = this.productRepo.create(productData);
      return await this.productRepo.save(product);
    } catch (error) {
      logger.error('Error creating product', { error, productData });
      throw error;
    }
  }

  async update(id: string, productData: Partial<Product>): Promise<Product> {
    try {
      await this.productRepo.update(id, productData);
      const updatedProduct = await this.findById(id);
      if (!updatedProduct) {
        throw new Error('Product not found after update');
      }
      return updatedProduct;
    } catch (error) {
      logger.error('Error updating product', { error, productId: id, productData });
      throw error;
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      const result = await this.productRepo.update(id, { active: false });
      return result.affected === 1;
    } catch (error) {
      logger.error('Error deleting product', { error, productId: id });
      throw error;
    }
  }

  async restore(id: string): Promise<boolean> {
    try {
      const result = await this.productRepo.update(id, { active: true });
      return result.affected === 1;
    } catch (error) {
      logger.error('Error restoring product', { error, productId: id });
      throw error;
    }
  }
}

// Export singleton instance
let productService: ProductService | null = null;

export const getProductService = (dataSource: DataSource): ProductService => {
  if (!productService) {
    productService = new ProductService(dataSource);
  }
  return productService;
};