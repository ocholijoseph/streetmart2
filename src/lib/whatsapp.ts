import axios from 'axios';
import { config } from '../config/environment';
import logger from './logger';
import { whatsappMessageCounter } from './metrics';
import { queues } from './queue';

// Message types
export enum MessageType {
  TEXT = 'text',
  TEMPLATE = 'template',
  IMAGE = 'image',
  LOCATION = 'location',
  INTERACTIVE = 'interactive',
}

// Message interfaces
export interface BaseMessage {
  to: string;
  type: MessageType;
}

export interface TextMessage extends BaseMessage {
  type: MessageType.TEXT;
  text: {
    body: string;
  };
}

export interface TemplateMessage extends BaseMessage {
  type: MessageType.TEMPLATE;
  template: {
    name: string;
    language: {
      code: string;
    };
    components?: Array<{
      type: string;
      parameters: Array<{
        type: string;
        [key: string]: any;
      }>;
    }>;
  };
}

export interface ImageMessage extends BaseMessage {
  type: MessageType.IMAGE;
  image: {
    link?: string;
    id?: string;
    caption?: string;
  };
}

export interface LocationMessage extends BaseMessage {
  type: MessageType.LOCATION;
  location: {
    latitude: number;
    longitude: number;
    name?: string;
    address?: string;
  };
}

export interface InteractiveMessage extends BaseMessage {
  type: MessageType.INTERACTIVE;
  interactive: {
    type: 'button' | 'list';
    header?: {
      type: 'text' | 'image';
      text?: string;
      image?: {
        link: string;
      };
    };
    body: {
      text: string;
    };
    footer?: {
      text: string;
    };
    action: {
      buttons?: Array<{
        type: 'reply';
        reply: {
          id: string;
          title: string;
        };
      }>;
      sections?: Array<{
        title: string;
        rows: Array<{
          id: string;
          title: string;
          description?: string;
        }>;
      }>;
    };
  };
}

export type WhatsAppMessage = 
  | TextMessage 
  | TemplateMessage 
  | ImageMessage 
  | LocationMessage 
  | InteractiveMessage;

// WhatsApp API client
class WhatsAppClient {
  private readonly apiUrl: string;
  private readonly headers: Record<string, string>;

  constructor() {
    this.apiUrl = `${config.WHATSAPP_API_URL}/${config.WHATSAPP_PHONE_NUMBER_ID}/messages`;
    this.headers = {
      'Authorization': `Bearer ${config.WHATSAPP_API_TOKEN}`,
      'Content-Type': 'application/json',
    };
  }

  // Send message directly
  async sendMessage(message: WhatsAppMessage): Promise<any> {
    try {
      const response = await axios.post(this.apiUrl, message, { headers: this.headers });
      whatsappMessageCounter.inc({ type: message.type, status: 'success' });
      logger.info('WhatsApp message sent successfully', { 
        messageType: message.type,
        to: message.to 
      });
      return response.data;
    } catch (error) {
      whatsappMessageCounter.inc({ type: message.type, status: 'error' });
      logger.error('Failed to send WhatsApp message', { 
        error,
        messageType: message.type,
        to: message.to 
      });
      throw error;
    }
  }

  // Queue message for sending
  async queueMessage(message: WhatsAppMessage): Promise<void> {
    await queues.whatsapp.add('send_message', message, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    });
  }

  // Template message helpers
  async sendOrderConfirmation(phone: string, orderDetails: any): Promise<void> {
    const message: TemplateMessage = {
      to: phone,
      type: MessageType.TEMPLATE,
      template: {
        name: 'order_confirmation',
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: orderDetails.id },
              { type: 'text', text: orderDetails.total },
              { type: 'text', text: orderDetails.items.length.toString() },
            ],
          },
        ],
      },
    };
    await this.queueMessage(message);
  }

  async sendPaymentInstructions(phone: string, paymentDetails: any): Promise<void> {
    const message: TemplateMessage = {
      to: phone,
      type: MessageType.TEMPLATE,
      template: {
        name: 'payment_instructions',
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: paymentDetails.amount },
              { type: 'text', text: paymentDetails.reference },
              { type: 'text', text: '10' }, // Payment window in minutes
            ],
          },
        ],
      },
    };
    await this.queueMessage(message);
  }

  async sendDeliveryUpdate(phone: string, deliveryDetails: any): Promise<void> {
    const message: TemplateMessage = {
      to: phone,
      type: MessageType.TEMPLATE,
      template: {
        name: 'delivery_update',
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: deliveryDetails.status },
              { type: 'text', text: deliveryDetails.eta || 'N/A' },
            ],
          },
        ],
      },
    };
    await this.queueMessage(message);
  }
}

// Create and export singleton instance
export const whatsapp = new WhatsAppClient();