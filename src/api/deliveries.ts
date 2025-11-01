import { Router, Request, Response } from 'express';
import pool from '../config/database';
import logger from '../lib/logger';

const router = Router();

// Calculate ETA based on distance and other factors
function calculateETA(staffLocation: {lat: number, lng: number},
                     deliveryLocation: {lat: number, lng: number},
                     zoneId: string): number {
  // Simple distance calculation (in reality, would use Google Maps API)
  const distance = calculateDistance(staffLocation, deliveryLocation);

  // Get base delivery time from zone
  const baseTime = 30; // Default base time in minutes

  // Add travel time (assuming 30 km/h average speed in city traffic)
  const travelTimeMinutes = (distance / 30) * 60;

  // Add buffer for traffic, loading, etc.
  const bufferTime = 5;

  return Math.ceil(baseTime + travelTimeMinutes + bufferTime);
}

// Calculate distance between two coordinates (simplified)
function calculateDistance(point1: {lat: number, lng: number},
                          point2: {lat: number, lng: number}): number {
  const R = 6371; // Earth's radius in km
  const dLat = (point2.lat - point1.lat) * Math.PI / 180;
  const dLon = (point2.lng - point1.lng) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Create delivery assignment
router.post('/assign', async (req: Request, res: Response) => {
  const client = await pool.connect();
  try {
    const { order_id, delivery_address, order_weight_kg = 5 } = req.body;

    if (!order_id || !delivery_address) {
      return res.status(400).json({
        success: false,
        error: 'Order ID and delivery address are required',
      });
    }

    await client.query('BEGIN');

    // Check if order exists and is in appropriate status
    const orderResult = await client.query(
      'SELECT id, status, total_cents FROM orders WHERE id = $1',
      [order_id]
    );

    if (orderResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: 'Order not found',
      });
    }

    const order = orderResult.rows[0];
    if (order.status !== 'payment_verified' && order.status !== 'preparing') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: `Order is ${order.status} and cannot be assigned for delivery`,
      });
    }

    // Check if delivery already exists for this order
    const existingDeliveryResult = await client.query(
      'SELECT id FROM delivery_assignments WHERE order_id = $1',
      [order_id]
    );

    if (existingDeliveryResult.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: 'Delivery already assigned for this order',
      });
    }

    // Find available delivery staff
    const staffResult = await client.query(
      'SELECT id, name, phone_number, vehicle_type, location, total_deliveries, rating FROM delivery_staff WHERE status = $1 AND is_active = true',
      ['available']
    );

    if (staffResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(503).json({
        success: false,
        error: 'No delivery staff available at the moment',
      });
    }

    // Parse delivery location (would normally geocode the address)
    const deliveryLocation = { lat: 6.5244, lng: 3.3792 }; // Default to estate location

    // Find closest staff member (simplified - in reality would use proper distance calculation)
    const assignedStaff = staffResult.rows[0];

    // Calculate ETA
    const eta_minutes = calculateETA(
      assignedStaff.location || { lat: 6.5244, lng: 3.3792 },
      deliveryLocation,
      delivery_address.zone_id || 'Z1'
    );

    // Create delivery assignment
    const deliveryResult = await client.query(
      `INSERT INTO delivery_assignments (order_id, staff_id, status, assigned_at)
       VALUES ($1, $2, 'assigned', NOW())
       RETURNING id, order_id, staff_id, status, assigned_at`,
      [order_id, assignedStaff.id]
    );

    const delivery = deliveryResult.rows[0];

    // Update staff status to busy
    await client.query(
      'UPDATE delivery_staff SET status = $1 WHERE id = $2',
      ['busy', assignedStaff.id]
    );

    // Update order status
    await client.query(
      'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2',
      ['ready_for_delivery', order_id]
    );

    await client.query('COMMIT');

    // Get complete delivery details with staff and order information
    const detailedResult = await pool.query(
      `SELECT da.id, da.order_id, da.status, da.assigned_at,
              ds.name as staff_name, ds.phone_number as staff_phone, ds.vehicle_type,
              o.order_number, o.total_cents
       FROM delivery_assignments da
       JOIN delivery_staff ds ON da.staff_id = ds.id
       JOIN orders o ON da.order_id = o.id
       WHERE da.id = $1`,
      [delivery.id]
    );

    const deliveryData = {
      ...detailedResult.rows[0],
      delivery_address: delivery_address.raw_address,
      delivery_location: deliveryLocation,
      eta_minutes: eta_minutes,
      eta_timestamp: new Date(Date.now() + eta_minutes * 60 * 1000),
    };

    logger.info('Delivery assigned', {
      deliveryId: delivery.id,
      orderId: order_id,
      staffId: assignedStaff.id,
      etaMinutes: eta_minutes,
    });

    res.status(201).json({
      success: true,
      data: deliveryData,
    });

  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Error assigning delivery', { error, body: req.body });
    res.status(500).json({
      success: false,
      error: 'Failed to assign delivery',
    });
  } finally {
    client.release();
  }
});

// Update delivery status
router.patch('/:id/status', async (req: Request, res: Response) => {
  const client = await pool.connect();
  try {
    const { status, current_location, notes } = req.body;
    const validStatuses = ['assigned', 'picked_up', 'in_transit', 'nearby', 'delivered', 'failed'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status',
      });
    }

    await client.query('BEGIN');

    // Get current delivery details
    const deliveryResult = await client.query(
      'SELECT da.id, da.order_id, da.staff_id, da.status, o.status as order_status FROM delivery_assignments da JOIN orders o ON da.order_id = o.id WHERE da.id = $1',
      [req.params.id]
    );

    if (deliveryResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: 'Delivery not found',
      });
    }

    const currentDelivery = deliveryResult.rows[0];

    // Update delivery status
    let updateQuery = `UPDATE delivery_assignments SET status = $1, updated_at = NOW()`;
    let updateParams = [status];
    let paramIndex = 2;

    if (status === 'picked_up') {
      updateQuery += `, picked_up_at = NOW()`;
    } else if (status === 'delivered') {
      updateQuery += `, delivered_at = NOW()`;
    }

    if (notes) {
      updateQuery += `, notes = $${paramIndex++}`;
      updateParams.push(notes);
    }

    updateQuery += ` WHERE id = $${paramIndex++}`;
    updateParams.push(req.params.id);

    await client.query(updateQuery, updateParams);

    // Update staff location if provided
    if (current_location) {
      await client.query(
        'UPDATE delivery_staff SET location = $1 WHERE id = $2',
        [JSON.stringify(current_location), currentDelivery.staff_id]
      );
    }

    // Update staff and order status based on delivery status
    if (status === 'delivered') {
      // Update staff status to available and increment delivery count
      await client.query(
        'UPDATE delivery_staff SET status = $1, total_deliveries = total_deliveries + 1 WHERE id = $2',
        ['available', currentDelivery.staff_id]
      );

      // Update order status to delivered
      await client.query(
        'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2',
        ['delivered', currentDelivery.order_id]
      );
    } else if (status === 'failed') {
      // Update staff status to available
      await client.query(
        'UPDATE delivery_staff SET status = $1 WHERE id = $2',
        ['available', currentDelivery.staff_id]
      );
    } else if (status === 'in_transit') {
      // Update order status
      await client.query(
        'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2',
        ['in_delivery', currentDelivery.order_id]
      );
    }

    await client.query('COMMIT');

    // Get updated delivery details
    const updatedResult = await pool.query(
      `SELECT da.id, da.order_id, da.staff_id, da.status, da.assigned_at,
              da.picked_up_at, da.delivered_at, da.notes,
              ds.name as staff_name, ds.phone_number as staff_phone,
              o.order_number, o.status as order_status
       FROM delivery_assignments da
       JOIN delivery_staff ds ON da.staff_id = ds.id
       JOIN orders o ON da.order_id = o.id
       WHERE da.id = $1`,
      [req.params.id]
    );

    logger.info('Delivery status updated', {
      deliveryId: req.params.id,
      newStatus: status,
      orderId: currentDelivery.order_id,
    });

    res.json({
      success: true,
      data: updatedResult.rows[0],
    });

  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Error updating delivery status', { error, deliveryId: req.params.id });
    res.status(500).json({
      success: false,
      error: 'Failed to update delivery status',
    });
  } finally {
    client.release();
  }
});

// Get all delivery staff
router.get('/staff', async (_req: Request, res: Response) => {
  try {
    const staffResult = await pool.query(
      `SELECT id, name, phone_number, vehicle_type, license_plate, status,
              location, total_deliveries, rating, is_active, created_at
       FROM delivery_staff
       WHERE is_active = true
       ORDER BY name ASC`
    );

    const total = staffResult.rows.length;
    const available = staffResult.rows.filter(s => s.status === 'available').length;

    res.json({
      success: true,
      data: {
        staff: staffResult.rows,
        total,
        available,
      },
    });

  } catch (error) {
    logger.error('Error getting delivery staff', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to get delivery staff',
    });
  }
});

// Get delivery zones
router.get('/zones', async (_req: Request, res: Response) => {
  try {
    const zonesResult = await pool.query(
      `SELECT id, name, zone_id, description, base_delivery_fee_cents,
              estimated_delivery_minutes, coordinates, is_active
       FROM delivery_zones
       WHERE is_active = true
       ORDER BY name ASC`
    );

    res.json({
      success: true,
      data: zonesResult.rows,
    });

  } catch (error) {
    logger.error('Error getting delivery zones', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to get delivery zones',
    });
  }
});

// Get deliveries by order
router.get('/order/:order_id', async (req: Request, res: Response) => {
  try {
    const deliveriesResult = await pool.query(
      `SELECT da.id, da.order_id, da.staff_id, da.status, da.assigned_at,
              da.picked_up_at, da.delivered_at, da.notes,
              ds.name as staff_name, ds.phone_number as staff_phone,
              o.order_number
       FROM delivery_assignments da
       JOIN delivery_staff ds ON da.staff_id = ds.id
       JOIN orders o ON da.order_id = o.id
       WHERE da.order_id = $1
       ORDER BY da.assigned_at DESC`,
      [req.params.order_id]
    );

    const total = deliveriesResult.rows.length;

    res.json({
      success: true,
      data: {
        deliveries: deliveriesResult.rows,
        total,
      },
    });

  } catch (error) {
    logger.error('Error getting order deliveries', { error, orderId: req.params.order_id });
    res.status(500).json({
      success: false,
      error: 'Failed to get order deliveries',
    });
  }
});

// Get active deliveries for staff
router.get('/staff/:staff_id/active', async (req: Request, res: Response) => {
  try {
    const activeDeliveriesResult = await pool.query(
      `SELECT da.id, da.order_id, da.status, da.assigned_at,
              ds.name as staff_name, ds.phone_number as staff_phone,
              o.order_number, o.total_cents, o.delivery_address
       FROM delivery_assignments da
       JOIN delivery_staff ds ON da.staff_id = ds.id
       JOIN orders o ON da.order_id = o.id
       WHERE da.staff_id = $1 AND da.status NOT IN ('delivered', 'failed')
       ORDER BY da.assigned_at DESC`,
      [req.params.staff_id]
    );

    const total = activeDeliveriesResult.rows.length;

    res.json({
      success: true,
      data: {
        deliveries: activeDeliveriesResult.rows,
        total,
      },
    });

  } catch (error) {
    logger.error('Error getting active deliveries for staff', {
      error,
      staffId: req.params.staff_id
    });
    res.status(500).json({
      success: false,
      error: 'Failed to get active deliveries',
    });
  }
});

// Get delivery by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const deliveryResult = await pool.query(
      `SELECT da.id, da.order_id, da.staff_id, da.status, da.assigned_at,
              da.picked_up_at, da.delivered_at, da.notes, da.failed_reason,
              ds.name as staff_name, ds.phone_number as staff_phone, ds.vehicle_type,
              ds.rating, ds.location as staff_location,
              o.order_number, o.total_cents, o.items, o.delivery_address,
              c.phone_number as customer_phone, c.name as customer_name
       FROM delivery_assignments da
       JOIN delivery_staff ds ON da.staff_id = ds.id
       JOIN orders o ON da.order_id = o.id
       JOIN customers c ON o.customer_id = c.id
       WHERE da.id = $1`,
      [req.params.id]
    );

    if (deliveryResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Delivery not found',
      });
    }

    res.json({
      success: true,
      data: deliveryResult.rows[0],
    });

  } catch (error) {
    logger.error('Error getting delivery', { error, deliveryId: req.params.id });
    res.status(500).json({
      success: false,
      error: 'Failed to get delivery',
    });
  }
});

// Track delivery location (real-time simulation)
router.get('/:id/track', async (req: Request, res: Response) => {
  try {
    const deliveryResult = await pool.query(
      `SELECT da.id, da.order_id, da.staff_id, da.status, da.assigned_at,
              ds.name as staff_name, ds.phone_number as staff_phone,
              ds.location as staff_location,
              o.order_number, o.delivery_address
       FROM delivery_assignments da
       JOIN delivery_staff ds ON da.staff_id = ds.id
       JOIN orders o ON da.order_id = o.id
       WHERE da.id = $1`,
      [req.params.id]
    );

    if (deliveryResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Delivery not found',
      });
    }

    const delivery = deliveryResult.rows[0];

    // Parse locations
    const staffLocation = delivery.staff_location ? JSON.parse(delivery.staff_location) : { lat: 6.5244, lng: 3.3792 };
    const deliveryAddress = delivery.delivery_address ? JSON.parse(delivery.delivery_address) : {};
    const deliveryLocation = { lat: 6.5244, lng: 3.3792 }; // Would be geocoded from address

    // Simulate real-time location updates
    let currentLocation = staffLocation;

    if (delivery.status === 'in_transit') {
      // Simulate movement towards destination
      const progress = Math.random() * 0.8; // 0-80% progress
      currentLocation = {
        lat: staffLocation.lat + (deliveryLocation.lat - staffLocation.lat) * progress,
        lng: staffLocation.lng + (deliveryLocation.lng - staffLocation.lng) * progress,
      };
    }

    const trackingData = {
      delivery_id: delivery.id,
      order_id: delivery.order_id,
      order_number: delivery.order_number,
      status: delivery.status,
      current_location: currentLocation,
      destination: deliveryLocation,
      eta_minutes: delivery.status === 'delivered' ? 0 : 30, // Simplified ETA
      eta_timestamp: new Date(Date.now() + (delivery.status === 'delivered' ? 0 : 30 * 60 * 1000)),
      distance_remaining_km: delivery.status === 'delivered' ? 0 :
        calculateDistance(currentLocation, deliveryLocation),
      staff_name: delivery.staff_name,
      staff_phone: delivery.staff_phone,
      updated_at: new Date(),
    };

    res.json({
      success: true,
      data: trackingData,
    });

  } catch (error) {
    logger.error('Error tracking delivery', { error, deliveryId: req.params.id });
    res.status(500).json({
      success: false,
      error: 'Failed to track delivery',
    });
  }
});

export default router;