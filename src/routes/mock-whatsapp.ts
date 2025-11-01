import { Request, Response, Router } from 'express';
import { WhatsAppMessage } from '../lib/whatsapp';
import { queues } from '../lib/queue';
import logger from '../lib/logger';
import { config } from '../config/environment';

const router = Router();

// In-memory message storage for development
const messageHistory: WhatsAppMessage[] = [];

// Mock incoming message structure
interface MockIncomingMessage {
  from: string;
  type: string;
  text?: {
    body: string;
  };
  interactive?: {
    type: string;
    button_reply?: {
      id: string;
      title: string;
    };
    list_reply?: {
      id: string;
      title: string;
    };
  };
}

// Only enable mock endpoints in development
if (config.NODE_ENV === 'development') {
  // Send mock message
  router.post('/mock/send', async (req: Request, res: Response) => {
    const mockMessage: MockIncomingMessage = req.body;
    
    try {
      // Add message to history
      messageHistory.push(req.body);
      
      // Log the mock message
      logger.info('Mock WhatsApp message received', { message: mockMessage });
      
      // Add to queue for processing
      await queues.whatsapp.add('process_incoming', {
        timestamp: new Date().toISOString(),
        ...mockMessage,
      });
      
      res.json({
        success: true,
        message: 'Mock message queued for processing',
      });
    } catch (error) {
      logger.error('Error processing mock message', { error });
      res.status(500).json({
        success: false,
        error: 'Failed to process mock message',
      });
    }
  });

  // Get message history
  router.get('/mock/history', (_req: Request, res: Response) => {
    res.json({
      success: true,
      messages: messageHistory,
    });
  });

  // Clear message history
  router.delete('/mock/history', (_req: Request, res: Response) => {
    messageHistory.length = 0;
    res.json({
      success: true,
      message: 'Message history cleared',
    });
  });

  // Mock webhook handler for local testing
  router.post('/mock/webhook', (req: Request, res: Response) => {
    const { body } = req;
    logger.info('Mock webhook received', { body });
    res.json({ success: true });
  });
}

export default router;