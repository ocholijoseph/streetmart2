import { Product } from '../../models/product';
import { formatPrice } from './utils';

export function formatProductDetails(product: Product): {
  type: string;
  interactive: {
    type: string;
    header?: { type: string; text: string };
    body: { text: string };
    footer?: { text: string };
    action: {
      buttons: Array<{
        type: string;
        reply: {
          id: string;
          title: string;
        };
      }>;
    };
  };
} {
  const stockStatus = product.stock > 0 ? '✓ In Stock' : '❌ Out of Stock';
  const detailText = [
    `*${product.name}*`,
    '',
    `Category: ${product.category}`,
    `Price: ₦${formatPrice(product.price)}`,
    `Status: ${stockStatus}`,
    '',
    product.description,
  ].join('\n');

  return {
    type: 'interactive',
    interactive: {
      type: 'button',
      header: {
        type: 'text',
        text: product.name,
      },
      body: {
        text: detailText,
      },
      footer: {
        text: product.stock > 0 ? 'Select quantity to order' : 'Currently out of stock',
      },
      action: {
        buttons: product.stock > 0
          ? [
              {
                type: 'reply',
                reply: {
                  id: `order_${product.id}_1`,
                  title: 'Order 1',
                },
              },
              {
                type: 'reply',
                reply: {
                  id: `order_${product.id}_2`,
                  title: 'Order 2',
                },
              },
              {
                type: 'reply',
                reply: {
                  id: `order_custom_${product.id}`,
                  title: 'Custom Quantity',
                },
              },
            ]
          : [
              {
                type: 'reply',
                reply: {
                  id: 'notify_restock',
                  title: 'Notify When Available',
                },
              },
            ],
      },
    },
  };
}

export function formatProductNotFoundError(productId: string): string {
  return `Sorry, I couldn't find the product (ID: ${productId}). It may have been removed or is no longer available.`;
}

export function formatCustomQuantityPrompt(product: Product): string {
  return [
    `How many units of *${product.name}* would you like to order?`,
    '',
    `Price per unit: ₦${formatPrice(product.price)}`,
    `Maximum available: ${product.stock} units`,
    '',
    'Reply with a number between 1 and the maximum available quantity.',
  ].join('\n');
}

export function formatQuantityError(product: Product, quantity: number): string {
  if (quantity < 1) {
    return 'Please enter a quantity greater than 0.';
  }
  if (quantity > product.stock) {
    return `Sorry, we only have ${product.stock} units of ${product.name} available.`;
  }
  return 'Invalid quantity. Please enter a valid number.';
}

export function formatOrderSummary(product: Product, quantity: number): {
  type: string;
  interactive: {
    type: string;
    header: { type: string; text: string };
    body: { text: string };
    action: {
      buttons: Array<{
        type: string;
        reply: {
          id: string;
          title: string;
        };
      }>;
    };
  };
} {
  const total = product.price * quantity;
  const summaryText = [
    '*Order Summary*',
    '',
    `Product: ${product.name}`,
    `Quantity: ${quantity}`,
    `Price per unit: ₦${formatPrice(product.price)}`,
    `Total: ₦${formatPrice(total)}`,
    '',
    'Confirm your order or modify the quantity.',
  ].join('\n');

  return {
    type: 'interactive',
    interactive: {
      type: 'button',
      header: {
        type: 'text',
        text: 'Confirm Order',
      },
      body: {
        text: summaryText,
      },
      action: {
        buttons: [
          {
            type: 'reply',
            reply: {
              id: `confirm_${product.id}_${quantity}`,
              title: 'Confirm Order',
            },
          },
          {
            type: 'reply',
            reply: {
              id: `modify_${product.id}`,
              title: 'Change Quantity',
            },
          },
          {
            type: 'reply',
            reply: {
              id: 'cancel',
              title: 'Cancel',
            },
          },
        ],
      },
    },
  };
}