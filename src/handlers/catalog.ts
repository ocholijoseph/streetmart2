import { WhatsAppMessage, MessageType } from '../lib/whatsapp';
import { AppDataSource } from '../../typeorm.config';
import { getProductService } from '../services/product';
import {
  formatCategoryList,
  formatProductList,
  formatInteractiveCatalog,
  formatSearchResults,
  formatCategoryProducts,
} from '../lib/formatters/catalog';
import logger from '../lib/logger';

const productService = getProductService(AppDataSource);

// Command handlers
export async function handleBrowseCommand(): Promise<WhatsAppMessage> {
  try {
    const categories = await productService.listCategories();
    return {
      type: MessageType.TEXT,
      text: {
        body: formatCategoryList(categories) + '\n\nReply with a category number to view products.',
      },
    };
  } catch (error) {
    logger.error('Error handling browse command', { error });
    throw error;
  }
}

export async function handleCategorySelect(categoryIndex: number): Promise<WhatsAppMessage> {
  try {
    const categories = await productService.listCategories();
    if (categoryIndex < 1 || categoryIndex > categories.length) {
      return {
        type: MessageType.TEXT,
        text: {
          body: 'Invalid category number. Please try again with a valid number.',
        },
      };
    }

    const category = categories[categoryIndex - 1];
    const products = await productService.findByCategory(category);

    return {
      type: MessageType.INTERACTIVE,
      ...formatCategoryProducts(products, category),
    };
  } catch (error) {
    logger.error('Error handling category selection', { error, categoryIndex });
    throw error;
  }
}

export async function handleSearchCommand(query: string): Promise<WhatsAppMessage> {
  try {
    if (!query.trim()) {
      return {
        type: MessageType.TEXT,
        text: {
          body: 'Please provide a search term. Example: "search rice" or "find bread"',
        },
      };
    }

    const products = await productService.search(query);
    return {
      type: MessageType.TEXT,
      text: {
        body: formatSearchResults(products, query),
      },
    };
  } catch (error) {
    logger.error('Error handling search command', { error, query });
    throw error;
  }
}

export async function handleCatalogCommand(): Promise<WhatsAppMessage> {
  try {
    const [products] = await productService.listActive();
    
    if (products.length === 0) {
      return {
        type: MessageType.TEXT,
        text: {
          body: 'No products available at the moment. Please try again later.',
        },
      };
    }

    return {
      type: MessageType.INTERACTIVE,
      ...formatInteractiveCatalog(products),
    };
  } catch (error) {
    logger.error('Error handling catalog command', { error });
    throw error;
  }
}

// Parse and route commands
export async function handleCatalogMessage(message: any): Promise<WhatsAppMessage> {
  try {
    const text = message.text?.body?.toLowerCase() || '';

    // Handle different command types
    if (text.startsWith('browse') || text === 'categories') {
      return handleBrowseCommand();
    }

    if (text.startsWith('search ') || text.startsWith('find ')) {
      const query = text.replace(/^(search|find)\s+/i, '');
      return handleSearchCommand(query);
    }

    if (text === 'catalog' || text === 'products') {
      return handleCatalogCommand();
    }

    // Check for category number selection
    const categoryMatch = text.match(/^(\d+)$/);
    if (categoryMatch) {
      return handleCategorySelect(parseInt(categoryMatch[1], 10));
    }

    // Handle interactive message responses
    if (message.interactive) {
      if (message.interactive.type === 'button_reply') {
        // Handle button responses
        const buttonId = message.interactive.button_reply.id;
        // TODO: Implement button response handling
      } else if (message.interactive.type === 'list_reply') {
        // Handle list selection responses
        const selectedId = message.interactive.list_reply.id;
        // TODO: Implement list selection handling
      }
    }

    // Default response for unrecognized messages
    return {
      type: MessageType.TEXT,
      text: {
        body: 'Available commands:\n' +
          '- "browse" or "categories" to view product categories\n' +
          '- "catalog" or "products" to view all products\n' +
          '- "search [term]" or "find [term]" to search products\n' +
          '- Enter a number to select a category',
      },
    };
  } catch (error) {
    logger.error('Error handling catalog message', { error, message });
    throw error;
  }
}