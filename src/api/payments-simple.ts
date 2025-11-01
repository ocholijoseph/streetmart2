import { Router, Request, Response } from 'express';
import logger from '../lib/logger';

const router = Router();

// Generate unique payment reference code
function generateReferenceCode(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `ST${timestamp}${random}`;
}

// Create a new payment
router.post('/', async (req: Request, res: Response) => {
  try {
    const { order_id, amount_cents } = req.body;

    // Validate input
    if (!order_id || !amount_cents) {
      return res.status(400).json({
        success: false,
        error: 'Order ID and amount are required',
      });
    }

    // Create mock payment
    const payment = {
      id: `payment_${Date.now()}`,
      order_id: order_id,
      reference_code: generateReferenceCode(),
      amount_cents: amount_cents,
      status: 'pending',
      bank_name: 'Street Mart Ltd',
      account_number: '1234567890',
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString() // 10 minutes
    };

    logger.info('Payment created', {
      payment_id: payment.id,
      reference_code: payment.reference_code,
      order_id: order_id,
      amount: amount_cents / 100
    });

    res.json({
      success: true,
      data: payment
    });

  } catch (error) {
    logger.error('Error creating payment', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create payment'
    });
  }
});

// Verify payment
router.post('/verify', async (req: Request, res: Response) => {
  try {
    const { reference_code } = req.body;

    if (!reference_code) {
      return res.status(400).json({
        success: false,
        error: 'Reference code is required'
      });
    }

    // Mock payment verification (always successful for demo)
    const payment = {
      id: `payment_${Date.now()}`,
      reference_code: reference_code,
      status: 'verified',
      verified_at: new Date().toISOString()
    };

    logger.info('Payment verified', { reference_code });

    res.json({
      success: true,
      data: payment
    });

  } catch (error) {
    logger.error('Error verifying payment', error);
    res.status(500).json({
      success: false,
      error: 'Failed to verify payment'
    });
  }
});

// Get payment by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    // Mock payment details
    const payment = {
      id: req.params.id,
      order_id: 'order_123456',
      reference_code: 'ST123456ABC',
      amount_cents: 25000,
      status: 'pending',
      bank_name: 'Street Mart Ltd',
      account_number: '1234567890',
      created_at: new Date().toISOString()
    };

    res.json({
      success: true,
      data: payment
    });

  } catch (error) {
    logger.error('Error getting payment', { error, paymentId: req.params.id });
    res.status(500).json({
      success: false,
      error: 'Failed to get payment'
    });
  }
});

export default router;