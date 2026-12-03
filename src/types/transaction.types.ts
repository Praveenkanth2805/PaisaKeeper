import type { BaseRecord, UUID } from "./common.types";

export type TransactionType = "income" | "expense" | "transfer";

export type PaymentMethod =
  | "cash"
  | "upi"
  | "card"
  | "net_banking"
  | "bank_transfer"
  | "other";

export interface Transaction extends BaseRecord {
  type: TransactionType;
  amount: number;
  title: string;
  description: string | null;
  categoryId: UUID | null;
  categoryName?: string | null;
  categoryIcon?: string | null;
  categoryColor?: string | null;
  categoryDetail?: string | null;
  accountId: UUID;
  destinationAccountId: UUID | null;
  paymentMethod: PaymentMethod;
  transactionDate: string;
  receiptUri: string | null;
  isRecurring: boolean;
  recurringRuleId: UUID | null;
}

export interface CreateTransactionInput {
  type: TransactionType;
  amount: number;
  title: string;
  description?: string;
  categoryId?: UUID;
  categoryDetail?: string;
  accountId: UUID;
  destinationAccountId?: UUID;
  paymentMethod: PaymentMethod;
  transactionDate: string;
}