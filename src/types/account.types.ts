import type { BaseRecord } from "./common.types";

export type AccountType =
  | "cash"
  | "bank"
  | "upi"
  | "wallet"
  | "savings"
  | "credit";

export interface Account extends BaseRecord {
  name: string;
  type: AccountType;
  openingBalance: number;
  currentBalance: number;
  institution: string | null;
  accountNumberLastFour: string | null;
  color: string;
  icon: string;
  isArchived: boolean;
  showOnHome: boolean;
  showInAccountList: boolean;
  showInTransactionHistory: boolean;
  showInReports: boolean;
  transactionPermission: "full" | "income_only" | "disabled";
}
