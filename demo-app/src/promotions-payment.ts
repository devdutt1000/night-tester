export function evaluatePaymentMethodDiscount(paymentMethod: string, subtotal: number, supportedMethods: Record<string, number>): number {
  if (!paymentMethod || subtotal < 0 || !supportedMethods) {
    throw new Error('Invalid payment method parameters');
  }

  const normalized = paymentMethod.trim().toLowerCase();
  const percentage = supportedMethods[normalized];

  if (percentage === undefined) {
    return 0;
  }

  return (subtotal * percentage) / 100;
}

export function validatePaymentMethod(method: string, allowedMethods: string[]): boolean {
  if (!method || !allowedMethods) {
    throw new Error('Method and allowedMethods required');
  }
  return allowedMethods.map(m => m.toLowerCase()).includes(method.trim().toLowerCase());
}

export function calculatePaymentDiscountTotal(subtotal: number, percentage: number): number {
  if (subtotal < 0 || percentage < 0) {
    throw new Error('Invalid subtotal or percentage');
  }
  return (subtotal * percentage) / 100;
}
