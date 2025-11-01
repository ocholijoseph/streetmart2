import { Order, OrderStatus } from '../../models/order';
import { OrderItem } from '../../models/order-item';
import { formatPrice, formatMoney, formatDateTime } from './utils';

/**
 * Format a single order item for display
 */
function formatOrderItem(item: OrderItem): string {
  const price = formatMoney(item.price * 100);
  const total = formatMoney(item.price * item.quantity * 100);
  return `${item.quantity}x ${item.product.name} @ ₦${price} each = ₦${total}`;
}

/**
 * Format order summary for WhatsApp message
 */
export function formatOrderSummary(order: Order): string {
  const items = order.items.map(formatOrderItem).join('\n');
  const subtotal = formatMoney(order.subtotal_cents);
  const delivery = formatMoney(order.transport_charge_cents);
  const total = formatMoney(order.total_cents);

  return `🛍️ Order Summary #${order.order_number}

Items:
${items}

Subtotal: ₦${subtotal}
Delivery: ₦${delivery}
Total: ₦${total}

Delivery to:
${order.address.raw_address}`;
}

/**
 * Format order confirmation for WhatsApp message
 */
export function formatOrderConfirmation(order: Order): string {
  return `${formatOrderSummary(order)}

Your order has been created. Please proceed with payment using the instructions below.

Need help? Reply with "help order" for assistance.`;
}

/**
 * Format order status update for WhatsApp message
 */
export function formatOrderStatus(order: Order): string {
  const status = order.status.replace(/_/g, ' ').toLowerCase();
  const when = formatDateTime(order.updated_at);

  let statusEmoji = '📦';
  switch (order.status) {
    case OrderStatus.PENDING_PAYMENT:
      statusEmoji = '💳';
      break;
    case OrderStatus.PAYMENT_VERIFIED:
      statusEmoji = '✅';
      break;
    case OrderStatus.PREPARING:
      statusEmoji = '👨‍🍳';
      break;
    case OrderStatus.READY_FOR_DELIVERY:
      statusEmoji = '📦';
      break;
    case OrderStatus.IN_DELIVERY:
      statusEmoji = '🚚';
      break;
    case OrderStatus.DELIVERED:
      statusEmoji = '✅';
      break;
    case OrderStatus.CANCELLED:
      statusEmoji = '❌';
      break;
  }

  return `${statusEmoji} Order #${order.order_number} Status Update

Current Status: ${status}
Last Updated: ${when}

${order.status === OrderStatus.CANCELLED && order.metadata?.cancellation_reason ? 
  `\nCancellation Reason: ${order.metadata.cancellation_reason}` : ''}

${order.delivery ? 
  `\nDelivery Details:\nEstimated Time: ${formatDateTime(order.delivery.eta as Date)}` : ''}

Items:
${order.items.map(formatOrderItem).join('\n')}

Need help? Reply with "help order" for assistance.`;
}

/**
 * Format order list for WhatsApp message
 */
export function formatOrderList(orders: Order[]): string {
  if (orders.length === 0) {
    return 'You have no orders yet.';
  }

  const header = '📋 Your Orders\n';
  const orderList = orders.map(order => {
    const status = order.status.replace('_', ' ').toLowerCase();
    const when = formatDateTime(order.created_at);
    const total = formatMoney(order.total_cents);
    
    return `Order #${order.order_number}
Status: ${status}
Total: ₦${total}
Ordered: ${when}`;
  }).join('\n\n');

  return `${header}\n${orderList}\n\nReply with "status [order number]" to check order details.`;
}