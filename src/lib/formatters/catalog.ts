import { Product } from '../../models/product';
import { formatPrice } from './utils';

interface CatalogSection {
  id: string;
  title: string;
  rows: Array<{
    id: string;
    title: string;
    description: string;
  }>;
}

export function formatCategoryList(categories: string[]): string {
  const header = '*Available Categories:*\n\n';
  return header + categories
    .map((category, index) => `${index + 1}. ${category}`)
    .join('\n');
}

export function formatProductList(products: Product[]): string {
  const header = '*Available Products:*\n\n';
  return header + products
    .map((product) => {
      const stockStatus = product.stock > 0 ? '✓ In Stock' : '❌ Out of Stock';
      return `*${product.name}*\n${product.description}\nPrice: ₦${formatPrice(product.price)}\n${stockStatus}\n`;
    })
    .join('\n');
}

export function formatInteractiveCatalog(products: Product[]): {
  type: string;
  interactive: {
    type: string;
    header: { type: string; text: string };
    body: { text: string };
    action: { sections: CatalogSection[] };
  };
} {
  // Group products by category
  const categories = new Map<string, Product[]>();
  products.forEach((product) => {
    if (!categories.has(product.category)) {
      categories.set(product.category, []);
    }
    categories.get(product.category)!.push(product);
  });

  // Create sections for each category
  const sections: CatalogSection[] = Array.from(categories.entries()).map(
    ([category, products]) => ({
      id: `cat_${category.toLowerCase().replace(/\s+/g, '_')}`,
      title: category,
      rows: products.map((product) => ({
        id: product.id,
        title: `${product.name} - ₦${formatPrice(product.price)}`,
        description: `${product.description}\n${product.stock > 0 ? '✓ In Stock' : '❌ Out of Stock'}`,
      })),
    })
  );

  return {
    type: 'interactive',
    interactive: {
      type: 'list',
      header: {
        type: 'text',
        text: 'Street Mart Product Catalog',
      },
      body: {
        text: 'Browse our products by category. Select an item to view details and order.',
      },
      action: {
        sections,
      },
    },
  };
}

export function formatSearchResults(products: Product[], query: string): string {
  if (products.length === 0) {
    return `No products found matching "${query}". Try a different search term or browse our categories.`;
  }

  const header = `*Search Results for "${query}":*\n\n`;
  return header + products
    .map((product) => {
      const stockStatus = product.stock > 0 ? '✓ In Stock' : '❌ Out of Stock';
      return `*${product.name}*\nCategory: ${product.category}\nPrice: ₦${formatPrice(product.price)}\n${stockStatus}\n`;
    })
    .join('\n');
}

export function formatCategoryProducts(products: Product[], category: string): {
  type: string;
  interactive: {
    type: string;
    header: { type: string; text: string };
    body: { text: string };
    action: { sections: CatalogSection[] };
  };
} {
  const section: CatalogSection = {
    id: `cat_${category.toLowerCase().replace(/\s+/g, '_')}`,
    title: category,
    rows: products.map((product) => ({
      id: product.id,
      title: `${product.name} - ₦${formatPrice(product.price)}`,
      description: `${product.description}\n${product.stock > 0 ? '✓ In Stock' : '❌ Out of Stock'}`,
    })),
  };

  return {
    type: 'interactive',
    interactive: {
      type: 'list',
      header: {
        type: 'text',
        text: `${category} Products`,
      },
      body: {
        text: `Browse our ${category.toLowerCase()} products. Select an item to view details and order.`,
      },
      action: {
        sections: [section],
      },
    },
  };
}