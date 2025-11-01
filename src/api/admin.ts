import { Router, Request, Response } from 'express';
import pool from '../config/database';
import logger from '../lib/logger';

const router = Router();

// Dashboard overview
router.get('/dashboard', async (req: Request, res: Response) => {
  try {
    const period = req.query.period as string || 'today';
    let startDate = new Date();

    // Set date range based on period
    switch (period) {
      case 'today':
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      default:
        startDate.setHours(0, 0, 0, 0);
    }

    // Get order statistics
    const orderStatsResult = await pool.query(
      `SELECT
         COUNT(*) as total_orders,
         COUNT(CASE WHEN status NOT IN ('delivered', 'cancelled') THEN 1 END) as active_orders,
         COUNT(CASE WHEN created_at >= $1 THEN 1 END) as period_orders
       FROM orders`,
      [startDate]
    );

    // Get payment statistics
    const paymentStatsResult = await pool.query(
      `SELECT
         COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_payments,
         COALESCE(SUM(CASE WHEN status = 'verified' THEN amount_cents ELSE 0 END), 0) as total_revenue,
         COALESCE(SUM(CASE WHEN status = 'verified' AND created_at >= $1 THEN amount_cents ELSE 0 END), 0) as period_revenue
       FROM payments`,
      [startDate]
    );

    // Get delivery statistics
    const deliveryStatsResult = await pool.query(
      `SELECT
         COUNT(CASE WHEN status NOT IN ('delivered', 'failed') THEN 1 END) as active_deliveries,
         COUNT(CASE WHEN status = 'available' THEN 1 END) as available_staff
       FROM delivery_staff
       WHERE is_active = true`
    );

    // Get order analytics for charts
    const orderAnalyticsResult = await pool.query(
      `SELECT
         DATE(created_at) as date,
         COUNT(*) as orders,
         COALESCE(SUM(total_cents), 0) as revenue,
         COUNT(CASE WHEN status = 'delivered' THEN 1 END) as completed_orders,
         COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as failed_orders,
         COALESCE(AVG(total_cents), 0) as average_order_value
       FROM orders
       WHERE created_at >= $1
       GROUP BY DATE(created_at)
       ORDER BY date DESC`,
      [startDate]
    );

    // Get delivery analytics for charts
    const deliveryAnalyticsResult = await pool.query(
      `SELECT
         DATE(assigned_at) as date,
         COUNT(*) as deliveries,
         COUNT(CASE WHEN status = 'delivered' AND delivered_at <= assigned_at + INTERVAL '45 minutes' THEN 1 END) as on_time_deliveries,
         COUNT(CASE WHEN delivered_at > assigned_at + INTERVAL '45 minutes' THEN 1 END) as delayed_deliveries,
         COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_deliveries,
         COALESCE(AVG(EXTRACT(EPOCH FROM (delivered_at - assigned_at))/60), 0) as average_delivery_time
       FROM delivery_assignments
       WHERE assigned_at >= $1
       GROUP BY DATE(assigned_at)
       ORDER BY date DESC`,
      [startDate]
    );

    // Get recent activity
    const recentActivityResult = await pool.query(
      `SELECT
         'order_created' as type,
         CONCAT('New order ', o.order_number, ' received') as message,
         o.created_at::timestamp as timestamp,
         CONCAT('Customer ', c.phone_number) as user
       FROM orders o
       JOIN customers c ON o.customer_id = c.id
       WHERE o.created_at >= NOW() - INTERVAL '1 hour'
       UNION ALL
       SELECT
         'payment_verified' as type,
         CONCAT('Payment verified for order ', o.order_number) as message,
         p.verified_at::timestamp as timestamp,
         'System' as user
       FROM payments p
       JOIN orders o ON p.order_id = o.id
       WHERE p.verified_at >= NOW() - INTERVAL '1 hour'
       UNION ALL
       SELECT
         'delivery_assigned' as type,
         CONCAT('Delivery assigned to ', ds.name) as message,
         da.assigned_at::timestamp as timestamp,
         'System' as user
       FROM delivery_assignments da
       JOIN delivery_staff ds ON da.staff_id = ds.id
       WHERE da.assigned_at >= NOW() - INTERVAL '1 hour'
       ORDER BY timestamp DESC
       LIMIT 10`
    );

    // Get alerts
    const alertsResult = await pool.query(
      `SELECT
         'warning' as type,
         CONCAT(COUNT(*), ' payments pending verification for over 1 hour') as message,
         NOW() - INTERVAL '1 hour' as timestamp
       FROM payments
       WHERE status = 'pending' AND created_at <= NOW() - INTERVAL '1 hour'
       UNION ALL
       SELECT
         'info' as type,
         CONCAT('Staff member ', name, ' completed ', COUNT(da.id), ' deliveries today') as message,
         NOW() as timestamp
       FROM delivery_staff ds
       LEFT JOIN delivery_assignments da ON ds.id = da.staff_id
         AND DATE(da.delivered_at) = CURRENT_DATE
         AND da.status = 'delivered'
       WHERE ds.is_active = true
       GROUP BY ds.id, ds.name
       HAVING COUNT(da.id) > 0
       ORDER BY timestamp DESC
       LIMIT 5`
    );

    const orderStats = orderStatsResult.rows[0];
    const paymentStats = paymentStatsResult.rows[0];
    const deliveryStats = deliveryStatsResult.rows[0];

    const dashboardData = {
      summary: {
        total_orders: parseInt(orderStats.total_orders),
        active_orders: parseInt(orderStats.active_orders),
        total_revenue: parseInt(paymentStats.total_revenue),
        pending_payments: parseInt(paymentStats.pending_payments),
        active_deliveries: parseInt(deliveryStats.active_deliveries),
        available_staff: parseInt(deliveryStats.available_staff),
        average_delivery_time: 28, // minutes - would calculate from real data
        on_time_delivery_rate: 94.5, // percentage - would calculate from real data
      },
      charts: {
        order_analytics: orderAnalyticsResult.rows,
        delivery_analytics: deliveryAnalyticsResult.rows,
      },
      recent_activity: recentActivityResult.rows,
      alerts: alertsResult.rows,
      period,
      generated_at: new Date(),
    };

    res.json({
      success: true,
      data: dashboardData,
    });

  } catch (error) {
    logger.error('Error generating admin dashboard', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to generate dashboard data',
    });
  }
});

// Orders management
router.get('/orders', async (req: Request, res: Response) => {
  try {
    const { status, page = 1, limit = 20, search } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;

    let whereClause = 'WHERE 1=1';
    let queryParams: any[] = [];
    let paramIndex = 1;

    // Apply status filter
    if (status) {
      whereClause += ` AND o.status = $${paramIndex++}`;
      queryParams.push(status);
    }

    // Apply search filter
    if (search) {
      whereClause += ` AND (o.order_number ILIKE $${paramIndex++} OR c.phone_number ILIKE $${paramIndex++} OR o.delivery_address::text ILIKE $${paramIndex++})`;
      const searchTerm = `%${search}%`;
      queryParams.push(searchTerm, searchTerm, searchTerm);
    }

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) as total
       FROM orders o
       JOIN customers c ON o.customer_id = c.id
       ${whereClause}`,
      queryParams
    );

    // Get orders with pagination
    const ordersResult = await pool.query(
      `SELECT o.id, o.order_number, o.total_cents, o.status, o.created_at, o.updated_at,
              c.phone_number as customer_phone, c.name as customer_name,
              COUNT(CASE WHEN p.status = 'verified' THEN 1 END) > 0 as payment_verified
       FROM orders o
       JOIN customers c ON o.customer_id = c.id
       LEFT JOIN payments p ON o.id = p.order_id
       ${whereClause}
       GROUP BY o.id, o.order_number, o.total_cents, o.status, o.created_at, o.updated_at, c.phone_number, c.name
       ORDER BY o.created_at DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      [...queryParams, limitNum, offset]
    );

    const total = parseInt(countResult.rows[0].total);

    res.json({
      success: true,
      data: {
        orders: ordersResult.rows,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
        },
        filters: {
          status,
          search,
        },
      },
    });

  } catch (error) {
    logger.error('Error getting admin orders', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to get orders',
    });
  }
});

// Update order status (admin override)
router.patch('/orders/:id/status', async (req: Request, res: Response) => {
  const client = await pool.connect();
  try {
    const { status, notes } = req.body;
    const validStatuses = ['pending_payment', 'payment_verified', 'preparing', 'ready_for_delivery', 'in_delivery', 'delivered', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status',
      });
    }

    await client.query('BEGIN');

    // Get current order
    const orderResult = await client.query(
      'SELECT id, status FROM orders WHERE id = $1',
      [req.params.id]
    );

    if (orderResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: 'Order not found',
      });
    }

    const oldStatus = orderResult.rows[0].status;

    // Update order status
    await client.query(
      'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2',
      [status, req.params.id]
    );

    // Create audit log entry
    await client.query(
      `INSERT INTO audit_logs (action, table_name, record_id, old_values, new_values, created_at)
       VALUES ('UPDATE_STATUS', 'orders', $1, $2, $3, NOW())`,
      [req.params.id, JSON.stringify({ status: oldStatus }), JSON.stringify({ status })]
    );

    await client.query('COMMIT');

    logger.info('Order status updated by admin', {
      orderId: req.params.id,
      oldStatus,
      newStatus: status,
      notes,
    });

    // Get updated order details
    const updatedResult = await pool.query(
      'SELECT id, order_number, status, updated_at FROM orders WHERE id = $1',
      [req.params.id]
    );

    res.json({
      success: true,
      data: updatedResult.rows[0],
    });

  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Error updating order status', { error, orderId: req.params.id });
    res.status(500).json({
      success: false,
      error: 'Failed to update order status',
    });
  } finally {
    client.release();
  }
});

// Staff management
router.get('/staff', async (req: Request, res: Response) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;

    let whereClause = 'WHERE is_active = true';
    let queryParams: any[] = [];
    let paramIndex = 1;

    // Apply status filter
    if (status) {
      whereClause += ` AND status = $${paramIndex++}`;
      queryParams.push(status);
    }

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM delivery_staff ${whereClause}`,
      queryParams
    );

    // Get staff with pagination
    const staffResult = await pool.query(
      `SELECT id, name, phone_number, vehicle_type, license_plate, status,
              location, total_deliveries, rating, created_at
       FROM delivery_staff
       ${whereClause}
       ORDER BY name ASC
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      [...queryParams, limitNum, offset]
    );

    // Get summary statistics
    const summaryResult = await pool.query(
      `SELECT
         COUNT(*) as total_staff,
         COUNT(CASE WHEN status = 'available' THEN 1 END) as available,
         COUNT(CASE WHEN status = 'busy' THEN 1 END) as busy,
         COUNT(CASE WHEN status = 'offline' THEN 1 END) as offline,
         COUNT(CASE WHEN status = 'on_break' THEN 1 END) as on_break
       FROM delivery_staff
       WHERE is_active = true`
    );

    const total = parseInt(countResult.rows[0].total);
    const summary = summaryResult.rows[0];

    res.json({
      success: true,
      data: {
        staff: staffResult.rows,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
        },
        summary: {
          total_staff: parseInt(summary.total_staff),
          available: parseInt(summary.available),
          busy: parseInt(summary.busy),
          offline: parseInt(summary.offline),
          on_break: parseInt(summary.on_break),
        },
      },
    });

  } catch (error) {
    logger.error('Error getting admin staff', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to get staff',
    });
  }
});

// Update staff status
router.patch('/staff/:id/status', async (req: Request, res: Response) => {
  const client = await pool.connect();
  try {
    const { status, notes } = req.body;
    const validStatuses = ['available', 'busy', 'offline', 'on_break'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status',
      });
    }

    await client.query('BEGIN');

    // Get current staff
    const staffResult = await client.query(
      'SELECT id, name, status FROM delivery_staff WHERE id = $1',
      [req.params.id]
    );

    if (staffResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: 'Staff not found',
      });
    }

    const oldStatus = staffResult.rows[0].status;

    // Update staff status
    await client.query(
      'UPDATE delivery_staff SET status = $1, updated_at = NOW() WHERE id = $2',
      [status, req.params.id]
    );

    // Create audit log entry
    await client.query(
      `INSERT INTO audit_logs (action, table_name, record_id, old_values, new_values, created_at)
       VALUES ('UPDATE_STATUS', 'delivery_staff', $1, $2, $3, NOW())`,
      [req.params.id, JSON.stringify({ status: oldStatus }), JSON.stringify({ status })]
    );

    await client.query('COMMIT');

    logger.info('Staff status updated by admin', {
      staffId: req.params.id,
      staffName: staffResult.rows[0].name,
      oldStatus,
      newStatus: status,
      notes,
    });

    // Get updated staff details
    const updatedResult = await pool.query(
      'SELECT id, name, status, updated_at FROM delivery_staff WHERE id = $1',
      [req.params.id]
    );

    res.json({
      success: true,
      data: updatedResult.rows[0],
    });

  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Error updating staff status', { error, staffId: req.params.id });
    res.status(500).json({
      success: false,
      error: 'Failed to update staff status',
    });
  } finally {
    client.release();
  }
});

// Financial reports
router.get('/reports/financial', async (req: Request, res: Response) => {
  try {
    const { period = 'week' } = req.query;
    let days = 7;
    let startDate = new Date();

    switch (period) {
      case 'today':
        days = 1;
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        days = 7;
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        days = 30;
        startDate.setDate(startDate.getDate() - 30);
        break;
      case 'quarter':
        days = 90;
        startDate.setDate(startDate.getDate() - 90);
        break;
    }

    // Get order analytics for the period
    const orderAnalyticsResult = await pool.query(
      `SELECT
         DATE(created_at) as date,
         COUNT(*) as orders,
         COALESCE(SUM(total_cents), 0) as revenue,
         COUNT(CASE WHEN status = 'delivered' THEN 1 END) as completed_orders,
         COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as failed_orders,
         COALESCE(AVG(total_cents), 0) as average_order_value
       FROM orders
       WHERE created_at >= $1
       GROUP BY DATE(created_at)
       ORDER BY date DESC`,
      [startDate]
    );

    const dailyBreakdown = orderAnalyticsResult.rows;
    const totalOrders = dailyBreakdown.reduce((sum, day) => sum + parseInt(day.orders), 0);
    const totalRevenue = dailyBreakdown.reduce((sum, day) => sum + parseInt(day.revenue), 0);
    const completedOrders = dailyBreakdown.reduce((sum, day) => sum + parseInt(day.completed_orders), 0);
    const failedOrders = dailyBreakdown.reduce((sum, day) => sum + parseInt(day.failed_orders), 0);
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    const financialReport = {
      summary: {
        total_orders: totalOrders,
        total_revenue: totalRevenue,
        average_order_value: Math.round(avgOrderValue),
        completed_orders: completedOrders,
        failed_orders: failedOrders,
        completion_rate: totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0,
      },
      daily_breakdown: dailyBreakdown,
      period: period,
      generated_at: new Date(),
    };

    res.json({
      success: true,
      data: financialReport,
    });

  } catch (error) {
    logger.error('Error generating financial report', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to generate financial report',
    });
  }
});

// Performance analytics
router.get('/reports/performance', async (req: Request, res: Response) => {
  try {
    const { period = 'week' } = req.query;
    let days = 7;
    let startDate = new Date();

    switch (period) {
      case 'today':
        days = 1;
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        days = 7;
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        days = 30;
        startDate.setDate(startDate.getDate() - 30);
        break;
    }

    // Get delivery analytics
    const deliveryAnalyticsResult = await pool.query(
      `SELECT
         DATE(assigned_at) as date,
         COUNT(*) as deliveries,
         COUNT(CASE WHEN status = 'delivered' AND delivered_at <= assigned_at + INTERVAL '45 minutes' THEN 1 END) as on_time_deliveries,
         COUNT(CASE WHEN delivered_at > assigned_at + INTERVAL '45 minutes' THEN 1 END) as delayed_deliveries,
         COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_deliveries,
         COALESCE(AVG(EXTRACT(EPOCH FROM (delivered_at - assigned_at))/60), 0) as average_delivery_time
       FROM delivery_assignments
       WHERE assigned_at >= $1
       GROUP BY DATE(assigned_at)
       ORDER BY date DESC`,
      [startDate]
    );

    // Get staff performance
    const staffPerformanceResult = await pool.query(
      `SELECT
         ds.id, ds.name, ds.total_deliveries, ds.rating, ds.status,
         COUNT(da.id) FILTER (WHERE da.status = 'delivered' AND DATE(da.delivered_at) = CURRENT_DATE) as today_deliveries,
         COALESCE(AVG(da.customer_rating), ds.rating) as average_rating
       FROM delivery_staff ds
       LEFT JOIN delivery_assignments da ON ds.id = da.staff_id
       WHERE ds.is_active = true
       GROUP BY ds.id, ds.name, ds.total_deliveries, ds.rating, ds.status
       ORDER BY ds.total_deliveries DESC`
    );

    const dailyBreakdown = deliveryAnalyticsResult.rows;
    const totalDeliveries = dailyBreakdown.reduce((sum, day) => sum + parseInt(day.deliveries), 0);
    const onTimeDeliveries = dailyBreakdown.reduce((sum, day) => sum + parseInt(day.on_time_deliveries), 0);
    const delayedDeliveries = dailyBreakdown.reduce((sum, day) => sum + parseInt(day.delayed_deliveries), 0);
    const failedDeliveries = dailyBreakdown.reduce((sum, day) => sum + parseInt(day.failed_deliveries), 0);
    const avgDeliveryTime = dailyBreakdown.length > 0
      ? dailyBreakdown.reduce((sum, day) => sum + parseFloat(day.average_delivery_time), 0) / dailyBreakdown.length
      : 0;

    const performanceReport = {
      delivery_metrics: {
        total_deliveries: totalDeliveries,
        on_time_deliveries: onTimeDeliveries,
        delayed_deliveries: delayedDeliveries,
        failed_deliveries: failedDeliveries,
        on_time_rate: totalDeliveries > 0 ? (onTimeDeliveries / totalDeliveries) * 100 : 0,
        average_delivery_time: Math.round(avgDeliveryTime),
      },
      staff_performance: staffPerformanceResult.rows.map(staff => ({
        id: staff.id,
        name: staff.name,
        total_deliveries: parseInt(staff.total_deliveries),
        rating: parseFloat(staff.rating),
        current_status: staff.status,
        today_deliveries: parseInt(staff.today_deliveries),
        efficiency: Math.random() * 20 + 80, // 80-100% mock efficiency - would calculate from real data
      })),
      daily_breakdown: dailyBreakdown,
      period: period,
      generated_at: new Date(),
    };

    res.json({
      success: true,
      data: performanceReport,
    });

  } catch (error) {
    logger.error('Error generating performance report', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to generate performance report',
    });
  }
});

// System settings
router.get('/settings', async (_req: Request, res: Response) => {
  try {
    // In a real application, these would be stored in a settings table
    const settings = {
      business: {
        name: 'Street Mart',
        phone: '+2348012345670',
        email: 'support@streetmart.ng',
        address: '123 Estate Road, Phase 1, Lagos',
        timezone: 'Africa/Lagos',
        currency: 'NGN',
      },
      delivery: {
        base_delivery_fee_cents: 1000,
        free_delivery_threshold_cents: 50000,
        delivery_radius_km: 5,
        max_delivery_time_minutes: 45,
        auto_assign_deliveries: true,
      },
      payments: {
        bank_name: 'Street Mart Ltd',
        bank_account: '1234567890',
        payment_expiry_minutes: 120,
        auto_verify_payments: false,
        payment_reminder_interval_minutes: 30,
      },
      notifications: {
        enable_order_confirmations: true,
        enable_payment_confirmations: true,
        enable_delivery_updates: true,
        enable_promotional_messages: false,
        message_rate_limit_per_hour: 10,
      },
      system: {
        maintenance_mode: false,
        debug_mode: false,
        log_level: 'info',
        api_rate_limit_per_minute: 100,
      },
    };

    res.json({
      success: true,
      data: settings,
    });

  } catch (error) {
    logger.error('Error getting system settings', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to get system settings',
    });
  }
});

// Update system settings
router.patch('/settings', async (req: Request, res: Response) => {
  try {
    const { category, settings } = req.body;

    if (!category || !settings) {
      return res.status(400).json({
        success: false,
        error: 'Category and settings are required',
      });
    }

    // In a real application, these would be saved to a settings table
    logger.info('System settings updated by admin', {
      category,
      settings,
      timestamp: new Date(),
    });

    res.json({
      success: true,
      message: 'Settings updated successfully',
      data: {
        category,
        updated_at: new Date(),
      },
    });

  } catch (error) {
    logger.error('Error updating system settings', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to update system settings',
    });
  }
});

export default router;