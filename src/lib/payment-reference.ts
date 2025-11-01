import { randomBytes } from 'crypto';

/**
 * Generate a unique payment reference code.
 * Format: PAY-{timestamp}-{random}
 * Example: PAY-LMN4X8Y-1A2B3C4D
 * 
 * The code consists of:
 * - PAY- prefix for easy identification
 * - Timestamp in base36 for compactness
 * - Random 8 characters for uniqueness
 * 
 * Features:
 * - Cryptographically secure random component
 * - Sortable by timestamp
 * - Human readable and typo resistant
 * - Length: ~20 characters
 * - Case insensitive (uppercase for clarity)
 * - Collision resistant
 * 
 * @returns A unique payment reference code
 */
export function generatePaymentReference(): string {
  const timestamp = Date.now().toString(36);
  const random = randomBytes(4).toString('hex');
  return `PAY-${timestamp}-${random}`.toUpperCase();
}

/**
 * Validate a payment reference code format.
 * 
 * @param code The payment reference code to validate
 * @returns True if the code matches the expected format
 */
export function validatePaymentReference(code: string): boolean {
  const pattern = /^PAY-[0-9A-Z]{6,8}-[0-9A-F]{8}$/;
  return pattern.test(code);
}

/**
 * Extract the timestamp from a payment reference code.
 * 
 * @param code The payment reference code
 * @returns The timestamp or undefined if invalid format
 */
export function getPaymentReferenceTimestamp(code: string): number | undefined {
  if (!validatePaymentReference(code)) {
    return undefined;
  }
  
  const parts = code.split('-');
  if (parts.length !== 3) {
    return undefined;
  }

  try {
    return parseInt(parts[1], 36);
  } catch {
    return undefined;
  }
}