import { APP_CONFIG } from "@/constants/app";

export function formatCurrency(
  amountInPaise: number,
  options?: {
    compact?: boolean;
    showDecimals?: boolean;
  }
): string {
  if (!Number.isSafeInteger(amountInPaise)) {
    throw new Error("Amount must be a safe integer in paise.");
  }

  const amount = amountInPaise / 100;

  return new Intl.NumberFormat(APP_CONFIG.locale, {
    style: "currency",
    currency: APP_CONFIG.currency,
    notation: options?.compact ? "compact" : "standard",
    minimumFractionDigits: options?.showDecimals ? 2 : 0,
    maximumFractionDigits: options?.showDecimals ? 2 : 0
  }).format(amount);
}

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees) || rupees < 0) {
    throw new Error("Enter a valid non-negative amount.");
  }

  const paise = Math.round(rupees * 100);

  if (!Number.isSafeInteger(paise)) {
    throw new Error("Amount is too large.");
  }

  return paise;
}

export function paiseToRupees(paise: number): number {
  if (!Number.isSafeInteger(paise)) {
    throw new Error("Amount must be a safe integer in paise.");
  }

  return paise / 100;
}