import { Router, Request, Response } from 'express';
import logger from '../lib/logger';

// WhatsApp simulation API for testing order flow

const router = Router();

// Simulate sending WhatsApp messages (in real implementation, this would call WhatsApp API)
const simulatedMessages: any[] = [];

function sendWhatsAppMessage(to: string, message: string) {
  const simulatedMessage = {
    id: String(simulatedMessages.length + 1),
    to: to,
    message: message,
    timestamp: new Date(),
    status: 'sent'
  };
  simulatedMessages.push(simulatedMessage);

  logger.info('WhatsApp message sent', {
    to,
    message: message.substring(0, 100) + (message.length > 100 ? '...' : ''),
    messageId: simulatedMessage.id
  });

  return simulatedMessage;
}

// Parse order requests from WhatsApp messages
function parseOrderFromMessage(message: string): any {
  const orderPatterns = [
    /(?:order|want|need|buy)\s+(.+)/i,
    /(.+)\s+(?:please|now)/i,
    /(.+)/i // fallback
  ];

  for (const pattern of orderPatterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      const itemsText = match[1].trim();

      // Simple parsing for product names and quantities
      const items: any[] = [];
      const productMap: Record<string, string> = {
        'rice': '1',
        'oil': '2',
        'tomato': '3',
        'tomatoes': '3',
        'bread': '4',
        'eggs': '5',
        'egg': '5'
      };

      // Extract quantities and products
      const itemMatches = itemsText.match(/(\d+)\s*(\w+)/g);
      if (itemMatches) {
        itemMatches.forEach(match => {
          const [, quantity, product] = match.toLowerCase().split(/\s+/);
          const productId = productMap[product];
          if (productId) {
            items.push({
              product_id: productId,
              quantity: parseInt(quantity)
            });
          }
        });
      }

      return items.length > 0 ? { items } : null;
    }
  }

  return null;
}

// Handle incoming WhatsApp messages
router.post('/simulate', async (req: Request, res: Response) => {
  try {
    const { from, message, message_type = 'text' } = req.body;

    if (!from || !message) {
      return res.status(400).json({
        success: false,
        error: 'From and message are required',
      });
    }

    logger.info('WhatsApp message received', {
      from,
      message: message.substring(0, 100),
      messageType: message_type
    });

    let response = '';

    // Handle different message types
    const lowerMessage = message.toLowerCase().trim();

    // Help/Menu command
    if (lowerMessage === 'help' || lowerMessage === 'menu' || lowerMessage === 'start') {
      response = `🛒 *Street Mart Menu*

📦 *Available Products:*
1. Royal Stallion Rice (50kg) - ₦250.00
2. Gino Olive Oil (1L) - ₦45.00
3. Fresh Tomatoes (1kg) - ₦12.00
4. Sliced Bread (1 loaf) - ₦8.00
5. Fresh Eggs (12 pieces) - ₦15.00

📝 *How to Order:*
Simply send: "2 rice 1 tomato"
(2 bags of rice and 1kg of tomatoes)

💳 *Payment:* Bank transfer with reference code
🚚 *Delivery:* 30-minute delivery within estate

Reply with your order or type "help" for this menu.`;
    }
    // Order commands
    else if (parseOrderFromMessage(message)) {
      const orderData = parseOrderFromMessage(message);

      // Simulate order processing
      response = `📋 *Order Received!*

🛍️ *Items:*
${orderData.items.map((item: any) =>
  `• ${item.quantity}x Product ${item.product_id}`
).join('\n')}

📍 *Delivery Address:* Please send your location or delivery address

💰 *Total:* Calculating...
📱 *Next:* We'll send payment instructions shortly

Reply with your delivery address to continue.`;
    }
    // Payment verification
    else if (lowerMessage.startsWith('paid ') || lowerMessage.startsWith('payment ')) {
      const referenceCode = lowerMessage.replace(/^(paid|payment)\s+/i, '').trim();

      if (referenceCode) {
        response = `✅ *Payment Verification Received*

🔗 *Reference Code:* ${referenceCode}
📋 *Status:* Processing...
⏱️ *ETA:* 2-5 minutes

We'll confirm your payment and update your order status shortly. Thank you!`;
      } else {
        response = `❓ *Payment Verification*

Please provide your payment reference code in this format:
"PAID [reference-code]"

Example: PAID STMHEHMHIEUFP326`;
      }
    }
    // Status check
    else if (lowerMessage === 'status' || lowerMessage === 'my orders') {
      response = `📊 *Your Orders*

No active orders found.

To check a specific order, reply with: "STATUS [order-number]"
Example: STATUS ORD-000001`;
    }
    // Default response
    else {
      response = `👋 *Welcome to Street Mart!*

I can help you with:
🛒 *Placing orders* - "2 rice 1 tomato"
📋 *Order status* - "status"
💳 *Payment verification* - "PAID [reference-code]"
❓ *Help* - "menu" or "help"

Type "menu" to see available products or send your order directly!`;
    }

    // Send the response
    const sentMessage = sendWhatsAppMessage(from, response);

    res.json({
      success: true,
      data: {
        messageId: sentMessage.id,
        response: response,
        processedAt: new Date()
      }
    });

  } catch (error) {
    logger.error('Error processing WhatsApp message', { error, body: req.body });
    res.status(500).json({
      success: false,
      error: 'Failed to process message',
    });
  }
});

// Get message history (for testing)
router.get('/messages', async (_req: Request, res: Response) => {
  try {
    res.json({
      success: true,
      data: {
        messages: simulatedMessages,
        total: simulatedMessages.length
      }
    });
  } catch (error) {
    logger.error('Error getting message history', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to get message history',
    });
  }
});

// Clear messages (for testing)
router.delete('/messages', async (_req: Request, res: Response) => {
  try {
    simulatedMessages.length = 0;
    res.json({
      success: true,
      message: 'Messages cleared'
    });
  } catch (error) {
    logger.error('Error clearing messages', { error });
    res.status(500).json({
      success: false,
      error: 'Failed to clear messages',
    });
  }
});

export default router;