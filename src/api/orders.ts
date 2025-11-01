import { Router, Request, Response } from 'express';
import logger from '../lib/logger';

const router = Router();

// Generate unique order number (mock version)
function generateOrderNumber(): string {
  const randomNum = Math.floor(Math.random() * 900000) + 100000;
  return `ORD-${randomNum}`;
}

// Create a new order
router.post('/', async (req: Request, res: Response) => {
  try {
    const { customer_phone, items, delivery_address } = req.body;

    // Validate input
    if (!customer_phone || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Customer phone and items are required',
      });
    }

    // Mock product prices and calculate total
    const mockProducts = {
      '1': { name: 'Royal Stallion Rice', price_cents: 25000 },
      '2': { name: 'Gino Olive Oil', price_cents: 4500 },
      '3': { name: 'Fresh Tomatoes', price_cents: 1200 },
      '4': { name: 'Sliced Bread', price_cents: 800 },
      '5': { name: 'Fresh Eggs', price_cents: 1500 }
    };

    let totalCents = 0;
    const processedItems = [];

    for (const item of items) {
      const product = mockProducts[item.product_id as keyof typeof mockProducts];
      if (!product) {
        return res.status(400).json({
          success: false,
          error: `Product with ID ${item.product_id} not found`,
        });
      }

      const itemTotal = product.price_cents * (item.quantity || 1);
      totalCents += itemTotal;

      processedItems.push({
        product_id: item.product_id,
        product_name: product.name,
        quantity: item.quantity || 1,
        unit_price_cents: product.price_cents,
        total_cents: itemTotal
      });
    }

    // Create mock order
    const order = {
      id: `order_${Date.now()}`,
      order_number: generateOrderNumber(),
      customer_phone,
      customer_name: `Customer ${customer_phone.slice(-4)}`,
      status: 'pending',
      items: processedItems,
      total_cents: totalCents,
      delivery_address: delivery_address || { raw_address: 'Default Address', zone_id: 'Z1' },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    logger.info('Order created successfully', {
      order_id: order.id,
      order_number: order.order_number,
      customer_phone,
      total_amount: totalCents / 100,
      items_count: items.length
    });

    res.json({
      success: true,
      data: order
    });

  } catch (error) {
    logger.error('Error creating order:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create order'
    });
  }
  });

// Get order by ID (mock)
router.get('/:id', async (req: Request, res: Response) => {
  try {
    // Mock order for demo
    const mockOrder = {
      id: req.params.id,
      order_number: 'ORD-123456',
      customer_phone: '+2348012345678',
      customer_name: 'Customer 5678',
      total_cents: 25000,
      status: 'pending',
      delivery_address: '123 Estate Road, Phase 1, Lagos',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    res.json({
      success: true,
      data: mockOrder
    });
  } catch (error) {
    logger.error('Error getting order', { error, orderId: req.params.id });
    res.status(500).json({
      success: false,
      error: 'Failed to get order',
    });
  }
});

// Get orders by customer phone (mock)
router.get('/customer/:phone', async (req: Request, res: Response) => {
  try {
    // Mock customer orders
    const mockOrders = [
      {
        id: 'order_1',
        order_number: 'ORD-123456',
        total_cents: 25000,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ];

    res.json({
      success: true,
      data: {
        orders: mockOrders,
        total: mockOrders.length
      }
    });
  } catch (error) {
    logger.error('Error getting customer orders', { error, phone: req.params.phone });
    res.status(500).json({
      success: false,
      error: 'Failed to get customer orders',
    });
  }
});

// Update order status (mock)
router.patch('/:id/status', async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending_payment', 'payment_verified', 'preparing', 'ready_for_delivery', 'in_delivery', 'delivered', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status',
      });
    }

    res.json({
      success: true,
      data: {
        id: req.params.id,
        status: status,
        updated_at: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('Error updating order status', { error, orderId: req.params.id });
    res.status(500).json({
      success: false,
      error: 'Failed to update order status',
    });
  }
});

export default router;