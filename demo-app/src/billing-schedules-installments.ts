export function computeScheduleInstallment(
  totalAmountCents: number,
  installmentIndex: number,
  totalInstallments: number
): number {
  if (totalAmountCents <= 0 || totalInstallments <= 0) {
    throw new Error('Total amount and installments must be positive');
  }
  if (installmentIndex < 0 || installmentIndex >= totalInstallments) {
    throw new Error('Installment index out of bounds');
  }
  const base = Math.floor(totalAmountCents / totalInstallments);
  const remainder = totalAmountCents % totalInstallments;
  return installmentIndex < remainder ? base + 1 : base;
}

export function validateScheduleFrequency(frequency: 'weekly' | 'monthly' | 'yearly'): boolean {
  const allowed = ['weekly', 'monthly', 'yearly'];
  if (!allowed.includes(frequency)) {
    throw new Error('Invalid schedule frequency');
  }
  return true;
}

export function formatScheduleInstallmentLabel(index: number, total: number): string {
  if (index < 0 || total <= 0 || index >= total) {
    throw new Error('Invalid installment labels');
  }
  return `Installment ${index + 1} of ${total}`;
}
