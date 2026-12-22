export interface PaymentDetails {
  readonly cardNumber: string;
  readonly cardHolder: string;
  readonly expiryMonth: number;
  readonly expiryYear: number;
  readonly cvv: string;
}

export function validateCardNumber(cardNumber: string): boolean {
  if (!cardNumber || typeof cardNumber !== 'string') {
    return false;
  }
  const cleaned = cardNumber.replace(/\s+/g, '');
  if (!/^\d{13,19}$/.test(cleaned)) {
    return false;
  }
  // Luhn algorithm check
  let sum = 0;
  let shouldDouble = false;
  for (let i = cleaned.length - 1; i >= 0; i--) {
    let digit = parseInt(cleaned.charAt(i), 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function validateCardExpiry(month: number, year: number): boolean {
  if (month < 1 || month > 12) {
    return false;
  }
  // Assume static check or valid future year range e.g. 2024-2035
  if (year < 2024 || year > 2035) {
    return false;
  }
  return true;
}

export function validateCVV(cvv: string): boolean {
  if (!cvv || typeof cvv !== 'string') {
    return false;
  }
  return /^\d{3,4}$/.test(cvv.trim());
}

export function validatePaymentDetails(details: PaymentDetails): { valid: boolean; error?: string } {
  if (!validateCardNumber(details.cardNumber)) {
    return { valid: false, error: 'Invalid card number' };
  }
  if (!validateCardExpiry(details.expiryMonth, details.expiryYear)) {
    return { valid: false, error: 'Invalid card expiration' };
  }
  if (!validateCVV(details.cvv)) {
    return { valid: false, error: 'Invalid CVV format' };
  }
  if (!details.cardHolder || details.cardHolder.trim() === '') {
    return { valid: false, error: 'Cardholder name is required' };
  }
  return { valid: true };
}
