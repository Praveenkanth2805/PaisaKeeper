
export function formatCurrency(
  amountInPaise: number,
  options?: {
    currency?: string;
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
    compact?: boolean;
  }
): string {
  const amount = Number.isFinite(amountInPaise) ? amountInPaise / 100 : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: options?.currency ?? 'INR',
    notation: options?.compact ? 'compact' : 'standard',
    minimumFractionDigits: options?.minimumFractionDigits ?? 0,
    maximumFractionDigits: options?.maximumFractionDigits ?? 2,
  }).format(amount);
}

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) throw new Error('Invalid rupee amount.');
  const paise = Math.round((rupees + Number.EPSILON) * 100);
  if (!Number.isSafeInteger(paise)) throw new Error('Amount is too large.');
  return paise;
}

export function paiseToRupees(paise: number): number {
  if (!Number.isSafeInteger(paise)) throw new Error('Invalid paise amount.');
  return paise / 100;
}
