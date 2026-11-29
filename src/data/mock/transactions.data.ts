import type { Transaction } from "@/types/transaction.types";

const now = new Date();

function dateFromDaysAgo(days: number): string {
  const date = new Date(now);
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

export const mockTransactions: Transaction[] = [
  {
    id: "a1b2c3d4-e5f6-4789-8123-456789abcdef",
    type: "expense",
    amount: 25000,
    title: "Lunch at restaurant",
    description: "Lunch with friends",
    categoryId: "food",
    accountId: "11111111-1111-4111-8111-111111111111",
    destinationAccountId: null,
    paymentMethod: "upi",
    transactionDate: dateFromDaysAgo(0),
    receiptUri: null,
    isRecurring: false,
    recurringRuleId: null,
    createdAt: dateFromDaysAgo(0),
    updatedAt: dateFromDaysAgo(0),
    deletedAt: null,
    version: 1,
    syncStatus: "synced"
  },
  {
    id: "b1b2c3d4-e5f6-4789-8123-456789abcdef",
    type: "income",
    amount: 1500000,
    title: "Monthly salary",
    description: "Salary credited",
    categoryId: "salary",
    accountId: "11111111-1111-4111-8111-111111111111",
    destinationAccountId: null,
    paymentMethod: "bank_transfer",
    transactionDate: dateFromDaysAgo(1),
    receiptUri: null,
    isRecurring: true,
    recurringRuleId: null,
    createdAt: dateFromDaysAgo(1),
    updatedAt: dateFromDaysAgo(1),
    deletedAt: null,
    version: 1,
    syncStatus: "synced"
  },
  {
    id: "c1b2c3d4-e5f6-4789-8123-456789abcdef",
    type: "expense",
    amount: 120000,
    title: "Shopping",
    description: "Clothes and accessories",
    categoryId: "shopping",
    accountId: "11111111-1111-4111-8111-111111111111",
    destinationAccountId: null,
    paymentMethod: "upi",
    transactionDate: dateFromDaysAgo(2),
    receiptUri: null,
    isRecurring: false,
    recurringRuleId: null,
    createdAt: dateFromDaysAgo(2),
    updatedAt: dateFromDaysAgo(2),
    deletedAt: null,
    version: 1,
    syncStatus: "synced"
  },
  {
    id: "d1b2c3d4-e5f6-4789-8123-456789abcdef",
    type: "expense",
    amount: 50000,
    title: "Petrol",
    description: "Fuel",
    categoryId: "transport",
    accountId: "11111111-1111-4111-8111-111111111111",
    destinationAccountId: null,
    paymentMethod: "upi",
    transactionDate: dateFromDaysAgo(3),
    receiptUri: null,
    isRecurring: false,
    recurringRuleId: null,
    createdAt: dateFromDaysAgo(3),
    updatedAt: dateFromDaysAgo(3),
    deletedAt: null,
    version: 1,
    syncStatus: "synced"
  },
  {
    id: "e1b2c3d4-e5f6-4789-8123-456789abcdef",
    type: "expense",
    amount: 80000,
    title: "Electricity bill",
    description: "Monthly electricity bill",
    categoryId: "bills",
    accountId: "11111111-1111-4111-8111-111111111111",
    destinationAccountId: null,
    paymentMethod: "upi",
    transactionDate: dateFromDaysAgo(4),
    receiptUri: null,
    isRecurring: true,
    recurringRuleId: null,
    createdAt: dateFromDaysAgo(4),
    updatedAt: dateFromDaysAgo(4),
    deletedAt: null,
    version: 1,
    syncStatus: "synced"
  }
];