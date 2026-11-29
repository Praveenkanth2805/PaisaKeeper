import type { Transaction } from "@/types/transaction.types";

export function calculateTransactionTotals(transactions: Transaction[]) {
  return transactions.reduce(
    (totals, transaction) => {
      if (transaction.deletedAt) return totals;

      if (transaction.type === "income") {
        totals.income += transaction.amount;
      } else if (transaction.type === "expense") {
        totals.expense += transaction.amount;
      }

      return totals;
    },
    { income: 0, expense: 0 }
  );
}

export function filterTransactions(
  transactions: Transaction[],
  search: string,
  type: "all" | "income" | "expense" | "transfer" = "all"
) {
  const query = search.trim().toLowerCase();

  return transactions
    .filter((transaction) => !transaction.deletedAt)
    .filter((transaction) => type === "all" || transaction.type === type)
    .filter((transaction) => {
      if (!query) return true;

      return (
        transaction.title.toLowerCase().includes(query) ||
        (transaction.description ?? "").toLowerCase().includes(query) ||
        (transaction.categoryId ?? "").toLowerCase().includes(query)
      );
    })
    .sort(
      (a, b) =>
        new Date(b.transactionDate).getTime() -
        new Date(a.transactionDate).getTime()
    );
}

export function calculateAccountBalance(
  openingBalance: number,
  transactions: Transaction[],
  accountId: string
): number {
  return transactions.reduce((balance, transaction) => {
    if (transaction.deletedAt) return balance;

    if (transaction.type === "income" && transaction.accountId === accountId) {
      return balance + transaction.amount;
    }

    if (transaction.type === "expense" && transaction.accountId === accountId) {
      return balance - transaction.amount;
    }

    if (transaction.type === "transfer") {
      if (transaction.accountId === accountId) {
        return balance - transaction.amount;
      }

      if (transaction.destinationAccountId === accountId) {
        return balance + transaction.amount;
      }
    }

    return balance;
  }, openingBalance);
}