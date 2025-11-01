import { Router } from 'express';
import { PaymentService } from '../services/payment';
import { PaymentVerificationProcessor } from '../queues/payment-verification';
import { authenticate, requireRole } from '../middleware/auth';
import validation from '../middleware/validation';
import logger from '../lib/logger';

const router = Router();
const paymentVerificationProcessor = new PaymentVerificationProcessor();

// Get payment details
router.get(
  '/payments/:id',
  authenticate,
  async (req, res) => {
    try {
      const paymentService = new PaymentService(req.app.locals.dataSource);
      const payment = await paymentService.getPayment(req.params.id);
      res.json(payment);
    } catch (error) {
      logger.error('Error getting payment', { error, paymentId: req.params.id });
      res.status(404).json({ error: 'Payment not found' });
    }
  }
);

// Verify payment (admin/staff only)
router.post(
  '/payments/verify',
  authenticate,
  requireRole(['admin', 'staff']),
  (req, res, next) => { next(); }, // Skip validation for now
  async (req, res) => {
    try {
      await paymentVerificationProcessor.addVerificationJob({
        payment_id: req.body.payment_id,
        reference_code: req.body.reference_code,
        bank_transaction_id: req.body.bank_transaction_id,
        receipt_image_url: req.body.receipt_image_url,
      });

      res.json({ message: 'Payment verification job queued' });
    } catch (error) {
      logger.error('Error queueing payment verification', {
        error,
        data: req.body,
      });
      res.status(500).json({ error: 'Failed to queue payment verification' });
    }
  }
);

// Refund payment (admin only)
router.post(
  '/payments/:id/refund',
  authenticate,
  requireRole(['admin']),
  async (req, res) => {
    try {
      if (!req.body.reason) {
        return res.status(400).json({ error: 'Refund reason is required' });
      }

      const paymentService = new PaymentService(req.app.locals.dataSource);
      const payment = await paymentService.refundPayment(
        req.params.id,
        req.body.reason
      );

      res.json(payment);
    } catch (error) {
      logger.error('Error refunding payment', {
        error,
        paymentId: req.params.id,
      });
      res.status(500).json({ error: 'Failed to refund payment' });
    }
  }
);

export default router;