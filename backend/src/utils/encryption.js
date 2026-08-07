import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const RAW_KEY = process.env.ENCRYPTION_KEY || 'attendos-default-encryption-secret-key-2026';
// Always produce a 32-byte key buffer for AES-256-CBC
const KEY_BUFFER = crypto.createHash('sha256').update(RAW_KEY).digest();
const IV_LENGTH = 16; // For AES, this is always 16

export function encrypt(text) {
  if (!text) return null;
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', KEY_BUFFER, iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

export function decrypt(text) {
  if (!text) return null;
  const textParts = text.split(':');
  if (textParts.length < 2) return null;
  const iv = Buffer.from(textParts.shift(), 'hex');
  const encryptedText = Buffer.from(textParts.join(':'), 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', KEY_BUFFER, iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}
