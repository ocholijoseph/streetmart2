import express, { Request, Response } from 'express';
import pool from '../config/database';
import logger from '../lib/logger';

export const router = express.Router();

// GET /products - Get all products with pagination and filtering
router.get('/', async (req: Request, res: Response) => {
  try {
    // Mock data for development - return sample products
    const mockProducts = [
      {
        id: '1',
        name: 'Royal Stallion Rice',
        description: 'Premium quality 50kg bag of long grain rice',
        price_cents: 25000,
        category: 'Grains & Rice',
        sku: 'RSR-50KG',
        stock_quantity: 25,
        image_url: '',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: '2',
        name: 'Gino Olive Oil',
        description: 'Pure olive oil 1L bottle',
        price_cents: 4500,
        category: 'Cooking Oil',
        sku: 'GINO-1L',
        stock_quantity: 50,
        image_url: '',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: '3',
        name: 'Fresh Tomatoes',
        description: 'Fresh red tomatoes 1kg',
        price_cents: 1200,
        category: 'Vegetables',
        sku: 'TOM-1KG',
        stock_quantity: 30,
        image_url: '',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: '4',
        name: 'Sliced Bread',
        description: 'Soft white sliced bread 1 loaf',
        price_cents: 800,
        category: 'Bakery',
        sku: 'BREAD-1',
        stock_quantity: 20,
        image_url: '',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: '5',
        name: 'Fresh Eggs',
        description: 'Large brown eggs 12 pieces',
        price_cents: 1500,
        category: 'Dairy & Eggs',
        sku: 'EGG-12',
        stock_quantity: 40,
        image_url: '',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ];

    // Apply filtering if needed
    let filteredProducts = mockProducts;
    const search = req.query.search as string;
    const category = req.query.category as string;

    if (search) {
      filteredProducts = mockProducts.filter(p =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (category) {
      filteredProducts = filteredProducts.filter(p => p.category === category);
    }

    logger.info('Products listing request', {
      totalProducts: filteredProducts.length,
      returnedProducts: filteredProducts.length
    });

    res.json({
      success: true,
      data: {
        products: filteredProducts,
        pagination: {
          page: 1,
          limit: 10,
          total: filteredProducts.length,
          totalPages: 1,
          hasMore: false
        }
      }
    });
  } catch (error) {
    logger.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// GET /products/categories - Get all unique product categories
router.get('/categories', async (req: Request, res: Response) => {
  try {
    // Mock categories for development
    const mockCategories = [
      'Grains & Rice',
      'Cooking Oil',
      'Vegetables',
      'Bakery',
      'Dairy & Eggs'
    ];

    res.json({
      success: true,
      data: {
        categories: mockCategories
      }
    });
  } catch (error) {
    logger.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// GET /products/search - Search products
router.get('/search', async (req: Request, res: Response) => {
  try {
    const q = req.query.q as string;
    const category = req.query.category as string;

    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Search query must be at least 2 characters'
      });
    }

    // Mock product data for search
    const mockProducts = [
      {
        id: '1',
        name: 'Royal Stallion Rice',
        description: 'Premium quality 50kg bag of long grain rice',
        price_cents: 25000,
        category: 'Grains & Rice',
        sku: 'RSR-50KG',
        stock_quantity: 25,
        image_url: '',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: '2',
        name: 'Gino Olive Oil',
        description: 'Pure olive oil 1L bottle',
        price_cents: 4500,
        category: 'Cooking Oil',
        sku: 'GINO-1L',
        stock_quantity: 50,
        image_url: '',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: '3',
        name: 'Fresh Tomatoes',
        description: 'Fresh red tomatoes 1kg',
        price_cents: 1200,
        category: 'Vegetables',
        sku: 'TOM-1KG',
        stock_quantity: 30,
        image_url: '',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: '4',
        name: 'Sliced Bread',
        description: 'Soft white sliced bread 1 loaf',
        price_cents: 800,
        category: 'Bakery',
        sku: 'BREAD-1',
        stock_quantity: 20,
        image_url: '',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      {
        id: '5',
        name: 'Fresh Eggs',
        description: 'Large brown eggs 12 pieces',
        price_cents: 1500,
        category: 'Dairy & Eggs',
        sku: 'EGG-12',
        stock_quantity: 40,
        image_url: '',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ];

    // Filter products based on search query
    const searchQuery = q.trim().toLowerCase();
    let filteredProducts = mockProducts.filter(product =>
      product.name.toLowerCase().includes(searchQuery) ||
      product.description.toLowerCase().includes(searchQuery) ||
      product.category.toLowerCase().includes(searchQuery) ||
      product.sku.toLowerCase().includes(searchQuery)
    );

    // Filter by category if specified
    if (category) {
      filteredProducts = filteredProducts.filter(p =>
        p.category.toLowerCase().includes(category.toLowerCase())
      );
    }

    logger.info('Product search', { query: q, results: filteredProducts.length });

    res.json({
      success: true,
      data: {
        query: q,
        products: filteredProducts,
        total: filteredProducts.length
      }
    });
  } catch (error) {
    logger.error('Error searching products:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search products'
    });
  }
});

// GET /products/:id - Get single product by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const query = `
      SELECT id, name, description, price_cents, category, sku, stock_quantity, image_url, is_active, created_at, updated_at
      FROM products
      WHERE id = $1 AND is_active = true
    `;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({ product: result.rows[0] });
  } catch (error) {
    logger.error('Error fetching product:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// GET /products/sku/:sku - Get product by SKU
router.get('/sku/:sku', async (req: Request, res: Response) => {
  try {
    const { sku } = req.params;

    const query = `
      SELECT id, name, description, price_cents, category, sku, stock_quantity, image_url, is_active, created_at, updated_at
      FROM products
      WHERE sku = $1 AND is_active = true
    `;

    const result = await pool.query(query, [sku]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({ product: result.rows[0] });
  } catch (error) {
    logger.error('Error fetching product by SKU:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

// Export the router
export default router;