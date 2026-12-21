import { useMemo } from "react";
import { useTransactionStore } from "@/store/transaction.store";
import { filterTransactions } from "../transaction.utils";
import type { TransactionFilter } from "../transaction.types";
import { useAccountStore } from "@/store/account.store";

export function useTransactions(
  search = "",
  filter: TransactionFilter = "all"
) {
  const transactions = useTransactionStore((state) => state.transactions);
  const accounts = useAccountStore((state) => state.accounts);
  const historyAccountIds = useMemo(
    () => new Set(accounts.filter((account) => account.showInTransactionHistory).map((account) => account.id)),
    [accounts]
  );
  const visibleTransactions = useMemo(
    () => transactions.filter((item) =>
      historyAccountIds.has(item.accountId) &&
      (item.type !== "transfer" || (item.destinationAccountId !== null && historyAccountIds.has(item.destinationAccountId)))
    ),
    [transactions, historyAccountIds]
  );

  const filteredTransactions = useMemo(
    () => filterTransactions(visibleTransactions, search, filter),
    [visibleTransactions, search, filter]
  );

  const activeTransactions = useMemo(
    () => visibleTransactions.filter((item) => !item.deletedAt),
    [visibleTransactions]
  );

  return {
    transactions: filteredTransactions,
    allTransactions: activeTransactions,
    totalCount: activeTransactions.length
  };
}
