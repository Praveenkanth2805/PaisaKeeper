import { useMemo } from "react";
import { useTransactionStore } from "@/store/transaction.store";
import { filterTransactions } from "../transaction.utils";
import type { TransactionFilter } from "../transaction.types";

export function useTransactions(
  search = "",
  filter: TransactionFilter = "all"
) {
  const transactions = useTransactionStore((state) => state.transactions);

  const filteredTransactions = useMemo(
    () => filterTransactions(transactions, search, filter),
    [transactions, search, filter]
  );

  const activeTransactions = useMemo(
    () => transactions.filter((item) => !item.deletedAt),
    [transactions]
  );

  return {
    transactions: filteredTransactions,
    allTransactions: activeTransactions,
    totalCount: activeTransactions.length
  };
}