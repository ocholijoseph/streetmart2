import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { config } from '../config/environment';

// Encryption algorithm
const ALGORITHM = 'aes-256-gcm';
const INPUT_ENCODING = 'utf8';
const OUTPUT_ENCODING = 'base64';

// Get encryption key from config
const getEncryptionKey = (): string => {
  return config.security.encryptionKey;
};

// Get initialization vector
const getIV = (): Buffer => {
  return crypto.randomBytes(16);
};

// Encrypt sensitive data
export const encrypt = (text: string): string => {
  try {
    const key = Buffer.from(getEncryptionKey(), INPUT_ENCODING);
    const iv = getIV();
    
    const cipher = crypto.createCipher(ALGORITHM, key, iv);
    
    let encrypted = cipher.update(text, INPUT_ENCODING, OUTPUT_ENCODING);
    encrypted += cipher.final(OUTPUT_ENCODING);
    
    // Extract auth tag
    const authTag = cipher.getAuthTag();
    
    // Combine IV, encrypted data, and auth tag
    const combined = Buffer.concat([iv, Buffer.from(encrypted, OUTPUT_ENCODING), authTag]);
    
    return combined.toString(OUTPUT_ENCODING);
  } catch (error) {
    throw new Error(`Encryption failed: ${error instanceof Error ? error.message : String(error)}`);
  }
};

// Decrypt sensitive data
export const decrypt = (encryptedData: string): string => {
  try {
    const key = Buffer.from(getEncryptionKey(), INPUT_ENCODING);
    const combined = Buffer.from(encryptedData, OUTPUT_ENCODING);
    
    // Extract IV, encrypted data, and auth tag
    const iv = combined.slice(0, 16);
    const authTag = combined.slice(combined.length - 16);
    const encrypted = combined.slice(16, combined.length - 16);
    
    const decipher = crypto.createDecipher(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, OUTPUT_ENCODING, INPUT_ENCODING);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    
    return decrypted.toString(INPUT_ENCODING);
  } catch (error) {
    throw new Error(`Decryption failed: ${error instanceof Error ? error.message : String(error)}`);
  }
};

// Hash password using bcrypt
export const hashPassword = async (password: string): Promise<string> => {
  try {
    const saltRounds = config.security.bcryptRounds;
    return bcrypt.hash(password, saltRounds);
  } catch (error) {
    throw new Error(`Password hashing failed: ${error instanceof Error ? error.message : String(error)}`);
  }
};

// Compare password with hash
export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  try {
    return bcrypt.compare(password, hash);
  } catch (error) {
    throw new Error(`Password comparison failed: ${error instanceof Error ? error.message : String(error)}`);
  }
};

// Generate random token
export const generateRandomToken = (length = 32): string => {
  return crypto.randomBytes(length).toString('hex');
};

// Generate secure random string
export const generateSecureRandomString = (length = 16): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return result;
};

// Create HMAC for data integrity verification
export const createHMAC = (data: string, secret?: string): string => {
  try {
    const hmacSecret = secret || getEncryptionKey();
    return crypto.createHmac('sha256', hmacSecret)
      .update(data, INPUT_ENCODING)
      .digest(OUTPUT_ENCODING);
  } catch (error) {
    throw new Error(`HMAC creation failed: ${error instanceof Error ? error.message : String(error)}`);
  }
};

// Verify HMAC
export const verifyHMAC = (data: string, hmac: string, secret?: string): boolean => {
  try {
    const expectedHMAC = createHMAC(data, secret);
    return crypto.timingSafeEqual(
      Buffer.from(hmac, OUTPUT_ENCODING),
      Buffer.from(expectedHMAC, OUTPUT_ENCODING)
    );
  } catch (error) {
    throw new Error(`HMAC verification failed: ${error instanceof Error ? error.message : String(error)}`);
  }
};