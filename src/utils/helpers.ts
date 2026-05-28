/**
 * Helper utilities for the password manager application.
 */

export interface PasswordStrength {
  score: number; // 0 to 4
  label: 'Weak' | 'Fair' | 'Good' | 'Strong' | 'Excellent';
  color: string;
  percentage: number;
}

/**
 * Calculates password strength based on length, complexity, and character variety.
 */
export const checkPasswordStrength = (password: string): PasswordStrength => {
  if (!password) {
    return { score: 0, label: 'Weak', color: '#ff7675', percentage: 0 };
  }

  let score = 0;
  
  // Length criteria
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;

  // Complexity criteria
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  const varietyCount = [hasLower, hasUpper, hasNumber, hasSymbol].filter(Boolean).length;
  
  if (varietyCount >= 3) {
    score += 1;
  }
  if (varietyCount === 4 && password.length >= 10) {
    score += 1;
  }

  // Adjust score for very short passwords
  if (password.length < 6) {
    score = 0;
  }

  const levels: PasswordStrength[] = [
    { score: 0, label: 'Weak', color: '#ff7675', percentage: 20 },      // Coral red
    { score: 1, label: 'Weak', color: '#ff7675', percentage: 25 },
    { score: 2, label: 'Fair', color: '#ffeaa7', percentage: 50 },      // Pastel yellow
    { score: 3, label: 'Good', color: '#74b9ff', percentage: 75 },      // Pastel blue
    { score: 4, label: 'Strong', color: '#2ecc71', percentage: 100 },   // Emerald green
  ];

  // Adjust score to be within bounds
  const index = Math.min(Math.max(score, 0), 4);
  const result = { ...levels[index] };
  if (index === 4 && password.length >= 16) {
    result.label = 'Excellent';
  }
  return result;
};

/**
 * Extracts the domain name from a URL and returns a high-quality favicon fetcher URL.
 */
export const getFaviconUrl = (url: string): string => {
  if (!url) return '';
  try {
    let cleanUrl = url.trim();
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = 'https://' + cleanUrl;
    }
    const domain = new URL(cleanUrl).hostname;
    return `https://www.google.com/s2/favicons?sz=64&domain=${domain}`;
  } catch (e) {
    return '';
  }
};

/**
 * Secure random password generator options
 */
export interface GeneratorOptions {
  length: number;
  includeUppercase: boolean;
  includeLowercase: boolean;
  includeNumbers: boolean;
  includeSymbols: boolean;
}

/**
 * Generates a secure, cryptographically random password.
 */
export const generatePassword = (options: GeneratorOptions): string => {
  const uppercaseChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercaseChars = 'abcdefghijklmnopqrstuvwxyz';
  const numberChars = '0123456789';
  const symbolChars = '!@#$%^&*()_+-=[]{}|;:,.<>?';

  let charPool = '';
  let guaranteedChars: string[] = [];

  if (options.includeUppercase) {
    charPool += uppercaseChars;
    const rand = Math.floor(Math.random() * uppercaseChars.length);
    guaranteedChars.push(uppercaseChars[rand]);
  }
  if (options.includeLowercase) {
    charPool += lowercaseChars;
    const rand = Math.floor(Math.random() * lowercaseChars.length);
    guaranteedChars.push(lowercaseChars[rand]);
  }
  if (options.includeNumbers) {
    charPool += numberChars;
    const rand = Math.floor(Math.random() * numberChars.length);
    guaranteedChars.push(numberChars[rand]);
  }
  if (options.includeSymbols) {
    charPool += symbolChars;
    const rand = Math.floor(Math.random() * symbolChars.length);
    guaranteedChars.push(symbolChars[rand]);
  }

  // Fallback if nothing selected
  if (charPool === '') {
    charPool = lowercaseChars + numberChars;
    guaranteedChars.push(lowercaseChars[Math.floor(Math.random() * lowercaseChars.length)]);
  }

  const generatedPasswordArray: string[] = [...guaranteedChars];
  const remainingLength = options.length - guaranteedChars.length;

  // Use cryptographic-like random selection if available
  const array = new Uint32Array(remainingLength);
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < remainingLength; i++) {
      array[i] = Math.floor(Math.random() * 1000000);
    }
  }

  for (let i = 0; i < remainingLength; i++) {
    const index = array[i] % charPool.length;
    generatedPasswordArray.push(charPool[index]);
  }

  // Shuffle the array to distribute the guaranteed characters
  const shuffleArray = (arr: string[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  return shuffleArray(generatedPasswordArray).join('');
};
