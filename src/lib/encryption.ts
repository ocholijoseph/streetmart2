import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { promisify } from 'util';
import logger from './logger';

// These should be loaded from secure environment variables in production
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'YOUR-32-CHAR-SECRET-KEY-GOES-HERE';
const ENCRYPTION_ALGORITHM = 'aes-256-gcm';

// Promisify the randomBytes function
const randomBytesAsync = promisify(randomBytes);

export async function encryptSensitiveData(data: Record<string, any>): Promise<Record<string, any>> {
  try {
    // Generate a random IV for each encryption
    const iv = await randomBytesAsync(16);
    
    // Create cipher
    const cipher = createCipheriv(ENCRYPTION_ALGORITHM, Buffer.from(ENCRYPTION_KEY), iv);
    
    // Encrypt the data
    const jsonData = JSON.stringify(data);
    const encryptedData = Buffer.concat([
      cipher.update(jsonData, 'utf8'),
      cipher.final(),
    ]);
    
    // Get the auth tag
    const authTag = cipher.getAuthTag();

    // Return encrypted data with IV and auth tag
    return {
      iv: iv.toString('base64'),
      data: encryptedData.toString('base64'),
      tag: authTag.toString('base64'),
    };
  } catch (error) {
    logger.error('Error encrypting sensitive data', { error });
    throw new Error('Failed to encrypt sensitive data');
  }
}

export async function decryptSensitiveData(encryptedData: Record<string, any>): Promise<Record<string, any>> {
  try {
    // Extract components
    const iv = Buffer.from(encryptedData.iv, 'base64');
    const tag = Buffer.from(encryptedData.tag, 'base64');
    const data = Buffer.from(encryptedData.data, 'base64');

    // Create decipher
    const decipher = createDecipheriv(ENCRYPTION_ALGORITHM, Buffer.from(ENCRYPTION_KEY), iv);
    decipher.setAuthTag(tag);

    // Decrypt the data
    const decrypted = Buffer.concat([
      decipher.update(data),
      decipher.final(),
    ]);

    // Parse and return the decrypted data
    return JSON.parse(decrypted.toString('utf8'));
  } catch (error) {
    logger.error('Error decrypting sensitive data', { error });
    throw new Error('Failed to decrypt sensitive data');
  }
}