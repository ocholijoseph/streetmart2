import { Router, Request, Response } from 'express';
import pool from '../config/database';
import logger from '../lib/logger';

const router = Router();

// Notification templates
const notificationTemplates = {
  order_confirmed: `📋 *Order Confirmed!*

🛍️ *Order Details:*
Order: {order_number}
Items: {items_count}
Total: ₦{total_amount}

📍 *Delivery Address:*
{delivery_address}

⏱️ *ETA:* {eta_minutes} minutes
🚚 *Delivery Staff:* {staff_name}

We'll notify you when your order is on the way!`,

  payment_verified: `✅ *Payment Verified!*

💰 *Payment Details:*
Reference: {reference_code}
Amount: ₦{amount}
Order: {order_number}

🚀 *Your order is now being prepared for delivery!*
⏱️ *ETA:* {eta_minutes} minutes`,

  out_for_delivery: `🚚 *Out for Delivery!*

Good news! Your order is now with our delivery partner.

📍 *Current Status:*
Order: {order_number}
Staff: {staff_name} ({staff_phone})
Vehicle: {vehicle_type}

⏱️ *ETA:* {eta_minutes} minutes
📍 *Track:* Real-time tracking available`,

  nearby: `📍 *Almost There!*

Your delivery partner is nearby and will arrive in approximately {nearby_minutes} minutes.

🛍️ *Order:* {order_number}
🚚 *Staff:* {staff_name}

Please have your payment confirmation ready if you haven't already paid!`,

  delivered: `✅ *Delivered Successfully!*

Great news! Your order has been delivered.

📦 *Order Details:*
Order: {order_number}
Delivered at: {delivered_time}
Items: {items_count}

💳 *Payment Status:* {payment_status}

Thank you for shopping with Street Mart! Please rate your delivery experience.

🌟 *Rate Staff:* {staff_name}
Reply with rating 1-5 (1=Poor, 5=Excellent)`,

  delivery_failed: `❌ *Delivery Attempt Failed*

We were unable to complete your delivery attempt.

📦 *Order:* {order_number}
🚚 *Staff:* {staff_name}
❌ *Reason:* {failure_reason}

📞 *Next Steps:*
Our customer service will contact you shortly to reschedule.
Or reply "CALL ME" to have us call you immediately.

We apologize for the inconvenience.`,

  order_delayed: `⏰ *Order Delay Notification*

We're experiencing a slight delay with your order.

📦 *Order:* {order_number}
⏱️ *Original ETA:* {original_eta} minutes
🕐 *New ETA:* {new_eta} minutes
📝 *Reason:* {delay_reason}

We apologize for the delay and appreciate your patience.
Your order will be delivered as soon as possible.`,

  payment_reminder: `💳 *Payment Reminder*

Your order is ready for delivery, but we're waiting for payment confirmation.

📦 *Order:* {order_number}
💰 *Amount:* ₦{amount}
🏦 *Bank:* [Bank Name]
📄 *Reference:* {reference_code}

💡 *How to Pay:*
1. Transfer ₦{amount} to our account
2. Reply "PAID {reference_code}" here
3. We'll confirm and process your delivery

⏰ *Expiry:* Payment expires in 2 hours`
};

// Send notification to database and WhatsApp (simulated)
async function sendNotification(
  customerId: string,
  orderId: string,
  type: string,
  message: string,
  title?: string
): Promise<any> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `INSERT INTO notifications (customer_id, order_id, type, title, message, status, sent_at)
       VALUES ($1, $2, $3, $4, $5, 'sent', NOW())
       RETURNING id, customer_id, order_id, type, title, message, status, sent_at`,
      [customerId, orderId, type, title || '', message]
    );

    const notification = result.rows[0];

    logger.info('Notification sent', {
      notificationId: notification.id,
      customerId,
      orderId,
      type,
      messageLength: message.length,
    });

    return notification;
  } finally {
    client.release();
  }
}

// Send order confirmation
router.post('/order/confirmed', async (req: Request, res: Response) => {
  try {
    const {
      order_id,
      order_number,
      customer_phone,
      items_count,
      total_amount,
      delivery_address,
      eta_minutes,
      staff_name
    } = req.body;

    if (!order_id || !customer_phone) {
      return res.status(400).json({
        success: false,
        error: 'Order ID and customer phone are required',
      });
    }

    // Get customer ID
    const customerResult = await pool.query(
      'SELECT id FROM customers WHERE phone_number = $1',
      [customer_phone]
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Customer not found',
      });
    }

    const customerId = customerResult.rows[0].id;

    const message = notificationTemplates.order_confirmed
      .replace('{order_number}', order_number || 'N/A')
      .replace('{items_count}', String(items_count || 0))
      .replace('{total_amount}', String((total_amount || 0) / 100))
      .replace('{delivery_address}', delivery_address || 'N/A')
      .replace('{eta_minutes}', String(eta_minutes || 30))
      .replace('{staff_name}', staff_name || 'Delivery Partner');

    const notification = await sendNotification(
      customerId,
      order_id,
      'order_confirmed',
      message,
      'Order Confirmed'
    );

    res.json({
      success: true,
      data: {
        notificationId: notification.id,
        sentAt: notification.sent_at,
        type: 'order_confirmed',
      },
    });

  } catch (error) {
    logger.error('Error sending order confirmation', { error, body: req.body });
    res.status(500).json({
      success: false,
      error: 'Failed to send order confirmation',
    });
  }
});

// Send payment verification notification
router.post('/payment/verified', async (req: Request, res: Response) => {
  try {
    const {
      order_id,
      order_number,
      customer_phone,
      reference_code,
      amount,
      eta_minutes
    } = req.body;

    if (!order_id || !customer_phone || !reference_code) {
      return res.status(400).json({
        success: false,
        error: 'Order ID, customer phone, and reference code are required',
      });
    }

    // Get customer ID
    const customerResult = await pool.query(
      'SELECT id FROM customers WHERE phone_number = $1',
      [customer_phone]
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Customer not found',
      });
    }

    const customerId = customerResult.rows[0].id;

    const message = notificationTemplates.payment_verified
      .replace('{reference_code}', reference_code)
      .replace('{amount}', String((amount || 0) / 100))
      .replace('{order_number}', order_number || 'N/A')
      .replace('{eta_minutes}', String(eta_minutes || 30));

    const notification = await sendNotification(
      customerId,
      order_id,
      'payment_verified',
      message,
      'Payment Verified'
    );

    res.json({
      success: true,
      data: {
        notificationId: notification.id,
        sentAt: notification.sent_at,
        type: 'payment_verified',
      },
    });

  } catch (error) {
    logger.error('Error sending payment verification', { error, body: req.body });
    res.status(500).json({
      success: false,
      error: 'Failed to send payment verification',
    });
  }
});

// Send out for delivery notification
router.post('/delivery/out-for-delivery', async (req: Request, res: Response) => {
  try {
    const {
      order_id,
      order_number,
      customer_phone,
      staff_name,
      staff_phone,
      vehicle_type,
      eta_minutes
    } = req.body;

    if (!order_id || !customer_phone || !staff_name) {
      return res.status(400).json({
        success: false,
        error: 'Order ID, customer phone, and staff name are required',
      });
    }

    // Get customer ID
    const customerResult = await pool.query(
      'SELECT id FROM customers WHERE phone_number = $1',
      [customer_phone]
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Customer not found',
      });
    }

    const customerId = customerResult.rows[0].id;

    const message = notificationTemplates.out_for_delivery
      .replace('{order_number}', order_number || 'N/A')
      .replace('{staff_name}', staff_name)
      .replace('{staff_phone}', staff_phone || 'N/A')
      .replace('{vehicle_type}', vehicle_type || 'motorcycle')
      .replace('{eta_minutes}', String(eta_minutes || 30));

    const notification = await sendNotification(
      customerId,
      order_id,
      'out_for_delivery',
      message,
      'Out for Delivery'
    );

    res.json({
      success: true,
      data: {
        notificationId: notification.id,
        sentAt: notification.sent_at,
        type: 'out_for_delivery',
      },
    });

  } catch (error) {
    logger.error('Error sending out for delivery notification', { error, body: req.body });
    res.status(500).json({
      success: false,
      error: 'Failed to send out for delivery notification',
    });
  }
});

// Send nearby notification
router.post('/delivery/nearby', async (req: Request, res: Response) => {
  try {
    const {
      order_id,
      order_number,
      customer_phone,
      staff_name,
      nearby_minutes = 5
    } = req.body;

    if (!order_id || !customer_phone || !staff_name) {
      return res.status(400).json({
        success: false,
        error: 'Order ID, customer phone, and staff name are required',
      });
    }

    // Get customer ID
    const customerResult = await pool.query(
      'SELECT id FROM customers WHERE phone_number = $1',
      [customer_phone]
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Customer not found',
      });
    }

    const customerId = customerResult.rows[0].id;

    const message = notificationTemplates.nearby
      .replace('{order_number}', order_number || 'N/A')
      .replace('{staff_name}', staff_name)
      .replace('{nearby_minutes}', String(nearby_minutes));

    const notification = await sendNotification(
      customerId,
      order_id,
      'nearby',
      message,
      'Delivery Nearby'
    );

    res.json({
      success: true,
      data: {
        notificationId: notification.id,
        sentAt: notification.sent_at,
        type: 'nearby',
      },
    });

  } catch (error) {
    logger.error('Error sending nearby notification', { error, body: req.body });
    res.status(500).json({
      success: false,
      error: 'Failed to send nearby notification',
    });
  }
});

// Send delivered notification
router.post('/delivery/delivered', async (req: Request, res: Response) => {
  try {
    const {
      order_id,
      order_number,
      customer_phone,
      items_count,
      delivered_time,
      payment_status,
      staff_name
    } = req.body;

    if (!order_id || !customer_phone || !staff_name) {
      return res.status(400).json({
        success: false,
        error: 'Order ID, customer phone, and staff name are required',
      });
    }

    // Get customer ID
    const customerResult = await pool.query(
      'SELECT id FROM customers WHERE phone_number = $1',
      [customer_phone]
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Customer not found',
      });
    }

    const customerId = customerResult.rows[0].id;

    const message = notificationTemplates.delivered
      .replace('{order_number}', order_number || 'N/A')
      .replace('{items_count}', String(items_count || 0))
      .replace('{delivered_time}', delivered_time || new Date().toLocaleString())
      .replace('{payment_status}', payment_status || 'Pending')
      .replace('{staff_name}', staff_name);

    const notification = await sendNotification(
      customerId,
      order_id,
      'delivered',
      message,
      'Order Delivered'
    );

    res.json({
      success: true,
      data: {
        notificationId: notification.id,
        sentAt: notification.sent_at,
        type: 'delivered',
      },
    });

  } catch (error) {
    logger.error('Error sending delivered notification', { error, body: req.body });
    res.status(500).json({
      success: false,
      error: 'Failed to send delivered notification',
    });
  }
});

// Send payment reminder
router.post('/payment/reminder', async (req: Request, res: Response) => {
  try {
    const {
      order_id,
      order_number,
      customer_phone,
      amount,
      reference_code,
      bank_name = 'Street Mart Ltd'
    } = req.body;

    if (!order_id || !customer_phone || !amount || !reference_code) {
      return res.status(400).json({
        success: false,
        error: 'Order ID, customer phone, amount, and reference code are required',
      });
    }

    // Get customer ID
    const customerResult = await pool.query(
      'SELECT id FROM customers WHERE phone_number = $1',
      [customer_phone]
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Customer not found',
      });
    }

    const customerId = customerResult.rows[0].id;

    const message = notificationTemplates.payment_reminder
      .replace('{order_number}', order_number || 'N/A')
      .replace('{amount}', String((amount || 0) / 100))
      .replace('{bank_name}', bank_name)
      .replace('{reference_code}', reference_code);

    const notification = await sendNotification(
      customerId,
      order_id,
      'payment_reminder',
      message,
      'Payment Reminder'
    );

    res.json({
      success: true,
      data: {
        notificationId: notification.id,
        sentAt: notification.sent_at,
        type: 'payment_reminder',
      },
    });

  } catch (error) {
    logger.error('Error sending payment reminder', { error, body: req.body });
    res.status(500).json({
      success: false,
      error: 'Failed to send payment reminder',
    });
  }
});

// Get notification history for customer
router.get('/customer/:phone', async (req: Request, res: Response) => {
  try {
    const notificationsResult = await pool.query(
      `SELECT n.id, n.type, n.title, n.message, n.status, n.sent_at, n.delivered_at, n.read_at,
              o.order_number
       FROM notifications n
       JOIN customers c ON n.customer_id = c.id
       LEFT JOIN orders o ON n.order_id = o.id
       WHERE c.phone_number = $1
       ORDER BY n.sent_at DESC
       LIMIT 50`,
      [req.params.phone]
    );

    const total = notificationsResult.rows.length;

    res.json({
      success: true,
      data: {
        notifications: notificationsResult.rows,
        total,
      },
    });

  } catch (error) {
    logger.error('Error getting customer notifications', {
      error,
      customerPhone: req.params.phone
    });
    res.status(500).json({
      success: false,
      error: 'Failed to get customer notifications',
    });
  }
});

// Get notifications by order
router.get('/order/:order_id', async (req: Request, res: Response) => {
  try {
    const notificationsResult = await pool.query(
      `SELECT n.id, n.type, n.title, n.message, n.status, n.sent_at, n.delivered_at, n.read_at,
              c.phone_number as customer_phone, c.name as customer_name,
              o.order_number
       FROM notifications n
       JOIN customers c ON n.customer_id = c.id
       JOIN orders o ON n.order_id = o.id
       WHERE n.order_id = $1
       ORDER BY n.sent_at DESC`,
      [req.params.order_id]
    );

    const total = notificationsResult.rows.length;

    res.json({
      success: true,
      data: {
        notifications: notificationsResult.rows,
        total,
      },
    });

  } catch (error) {
    logger.error('Error getting order notifications', {
      error,
      orderId: req.params.order_id
    });
    res.status(500).json({
      success: false,
      error: 'Failed to get order notifications',
    });
  }
});

// Get notification templates
router.get('/templates', async (_req: Request, res: Response) => {
  try {
    res.json({
      success: true,
      data: Object.keys(notificationTemplates),
    });
  } catch (error) {
    logger.error('Error getting notification templates', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to get notification templates',
    });
  }
});

// Send custom notification (admin use)
router.post('/custom', async (req: Request, res: Response) => {
  try {
    const { customer_phone, order_id, message, type = 'custom', title } = req.body;

    if (!customer_phone || !message) {
      return res.status(400).json({
        success: false,
        error: 'Customer phone and message are required',
      });
    }

    // Get customer ID
    const customerResult = await pool.query(
      'SELECT id FROM customers WHERE phone_number = $1',
      [customer_phone]
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Customer not found',
      });
    }

    const customerId = customerResult.rows[0].id;

    const notification = await sendNotification(
      customerId,
      order_id || null,
      type,
      message,
      title || 'Custom Notification'
    );

    res.json({
      success: true,
      data: {
        notificationId: notification.id,
        sentAt: notification.sent_at,
        type: type,
      },
    });

  } catch (error) {
    logger.error('Error sending custom notification', { error, body: req.body });
    res.status(500).json({
      success: false,
      error: 'Failed to send custom notification',
    });
  }
});

// Get all notifications (admin use)
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    const notificationsResult = await pool.query(
      `SELECT n.id, n.type, n.title, n.message, n.status, n.sent_at, n.delivered_at, n.read_at,
              c.phone_number as customer_phone, c.name as customer_name,
              o.order_number
       FROM notifications n
       JOIN customers c ON n.customer_id = c.id
       LEFT JOIN orders o ON n.order_id = o.id
       ORDER BY n.sent_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    // Get total count
    const countResult = await pool.query('SELECT COUNT(*) as total FROM notifications');
    const total = parseInt(countResult.rows[0].total);

    res.json({
      success: true,
      data: {
        notifications: notificationsResult.rows,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasMore: page * limit < total
        }
      },
    });

  } catch (error) {
    logger.error('Error getting all notifications', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to get notifications',
    });
  }
});

// Update notification status (e.g., mark as delivered or read)
router.patch('/:id/status', async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    const validStatuses = ['sent', 'delivered', 'read', 'failed'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status',
      });
    }

    let updateQuery = `UPDATE notifications SET status = $1`;
    let updateParams = [status];
    let paramIndex = 2;

    if (status === 'delivered') {
      updateQuery += `, delivered_at = NOW()`;
    } else if (status === 'read') {
      updateQuery += `, read_at = NOW()`;
    }

    updateQuery += ` WHERE id = $${paramIndex++} RETURNING id, type, status, sent_at, delivered_at, read_at`;
    updateParams.push(req.params.id);

    const result = await pool.query(updateQuery, updateParams);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Notification not found',
      });
    }

    logger.info('Notification status updated', {
      notificationId: req.params.id,
      newStatus: status,
    });

    res.json({
      success: true,
      data: result.rows[0],
    });

  } catch (error) {
    logger.error('Error updating notification status', { error, notificationId: req.params.id });
    res.status(500).json({
      success: false,
      error: 'Failed to update notification status',
    });
  }
});

export default router;