import { Delivery, DeliveryStatus } from '../models/delivery';

const STATUS_EMOJIS = {
  [DeliveryStatus.ASSIGNED]: '🔄',
  [DeliveryStatus.ENROUTE]: '🚚',
  [DeliveryStatus.ARRIVING]: '📍',
  [DeliveryStatus.DELIVERED]: '✅',
  [DeliveryStatus.FAILED]: '❌',
};

const STATUS_DESCRIPTIONS = {
  [DeliveryStatus.ASSIGNED]: 'Your order is being prepared for delivery',
  [DeliveryStatus.ENROUTE]: 'Your order is on its way',
  [DeliveryStatus.ARRIVING]: 'Driver is approaching your location',
  [DeliveryStatus.DELIVERED]: 'Order has been delivered',
  [DeliveryStatus.FAILED]: 'Delivery could not be completed',
};

export function formatDeliveryStatus(delivery: Delivery): string {
  const status = delivery.status;
  const emoji = STATUS_EMOJIS[status];
  const description = STATUS_DESCRIPTIONS[status];
  
  let message = `${emoji} Order #${delivery.order.order_number} - ${description}\n\n`;

  if (delivery.eta && [DeliveryStatus.ASSIGNED, DeliveryStatus.ENROUTE, DeliveryStatus.ARRIVING].includes(status)) {
    const eta = new Date(delivery.eta);
    const etaTime = eta.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    message += `Expected delivery by: ${etaTime}\n\n`;
  }

  if (status === DeliveryStatus.ENROUTE || status === DeliveryStatus.ARRIVING) {
    message += 'Your driver is on the way.\n';
    if (delivery.driver_id) {
      message += 'You\'ll be notified when they\'re close to your location.\n\n';
    }
  }

  if (status === DeliveryStatus.DELIVERED && delivery.proof_photo_url) {
    message += `Delivery confirmation photo: ${delivery.proof_photo_url}\n\n`;
  }

  if (status === DeliveryStatus.FAILED) {
    message += '\nOur customer service team will contact you shortly to resolve this.';
  }

  return message;
}