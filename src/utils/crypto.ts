import CryptoJS from 'crypto-js';

/**
 * Derives a consistent encryption key from a master key (e.g. user password).
 * This ensures we have a standard 256-bit key representation.
 */
export const deriveKey = (password: string): string => {
  return CryptoJS.SHA256(password).toString();
};

/**
 * Encrypts plain text using a derived master key.
 */
export const encryptText = (plainText: string, masterKey: string): string => {
  if (!plainText) return '';
  const key = deriveKey(masterKey);
  return CryptoJS.AES.encrypt(plainText, key).toString();
};

/**
 * Decrypts cipher text using a derived master key.
 * Returns an empty string if decryption fails.
 */
export const decryptText = (cipherText: string, masterKey: string): string => {
  if (!cipherText) return '';
  try {
    const key = deriveKey(masterKey);
    const bytes = CryptoJS.AES.decrypt(cipherText, key);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    return decrypted;
  } catch (error) {
    console.error('Decryption failed:', error);
    return '';
  }
};
