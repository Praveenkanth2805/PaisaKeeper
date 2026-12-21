
import { useMemo } from "react";
import { ALL_CATEGORIES } from "@/constants/categories";
import { useAccountStore } from "@/store/account.store";
import { useTransactionStore } from "@/store/transaction.store";
import type {
  ChartData,
  CategoryData,
  DashboardInsight
} from "@/features/dashboard/dashboard.types";

function getMonthKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

function getPercentageChange(current: number, previous: number) {
  if (previous <= 0) return 0;
  return ((current - previous) / previous) * 100;
}

export function useDashboard(selectedMonth: Date = new Date()) {
  const accounts = useAccountStore((state) => state.accounts);
  const transactions = useTransactionStore((state) => state.transactions);

  return useMemo(() => {
    const activeAccounts = accounts.filter(
      (account) => !account.isArchived && !account.deletedAt && account.showOnHome
    );
    const homeAccountIds = new Set(activeAccounts.map((account) => account.id));

    const activeTransactions = transactions.filter(
      (transaction) =>
        !transaction.deletedAt &&
        homeAccountIds.has(transaction.accountId) &&
        (transaction.type !== "transfer" ||
          (transaction.destinationAccountId !== null &&
            homeAccountIds.has(transaction.destinationAccountId)))
    );

    const now = new Date();
    const selectedDate = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), 1);
    const currentMonth = getMonthKey(selectedDate);
    const previousDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1);
    const previousMonth = getMonthKey(previousDate);
    const selectedMonthLabel = selectedDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

    const currentTransactions = activeTransactions.filter(
      (transaction) =>
        getMonthKey(new Date(transaction.transactionDate)) === currentMonth
    );

    const previousTransactions = activeTransactions.filter(
      (transaction) =>
        getMonthKey(new Date(transaction.transactionDate)) === previousMonth
    );

    const getTotals = (items: typeof activeTransactions) => ({
      income: items
        .filter((item) => item.type === "income")
        .reduce((sum, item) => sum + item.amount, 0),
      expense: items
        .filter((item) => item.type === "expense")
        .reduce((sum, item) => sum + item.amount, 0)
    });

    const currentTotals = getTotals(currentTransactions);
    const previousTotals = getTotals(previousTransactions);

    const monthlySavings = currentTotals.income - currentTotals.expense;
    const savingsRate = currentTotals.income > 0
      ? (monthlySavings / currentTotals.income) * 100
      : 0;

    const totalBalance = activeAccounts.reduce(
      (sum, account) => sum + account.currentBalance,
      0
    );

    const recentTransactions = [...activeTransactions]
      .sort(
        (a, b) =>
          new Date(b.transactionDate).getTime() -
          new Date(a.transactionDate).getTime()
      )
      .slice(0, 5);

    const chart: ChartData[] = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      const monthKey = getMonthKey(date);
      const monthTransactions = activeTransactions.filter(
        (item) => getMonthKey(new Date(item.transactionDate)) === monthKey
      );
      const totals = getTotals(monthTransactions);

      return {
        label: date.toLocaleDateString("en-IN", { month: "short" }),
        income: totals.income,
        expense: totals.expense
      };
    });

    const expenseGroups = new Map<string, number>();

    for (const transaction of currentTransactions) {
      if (transaction.type !== "expense") continue;

      const categoryId = transaction.categoryId ?? "other_expense";
      expenseGroups.set(
        categoryId,
        (expenseGroups.get(categoryId) ?? 0) + transaction.amount
      );
    }

    const totalExpense = currentTotals.expense;

    const categories: CategoryData[] = Array.from(expenseGroups.entries())
      .map(([id, amount]) => {
        const category = ALL_CATEGORIES.find((item) => item.id === id);
        const fallback = ALL_CATEGORIES.find(
          (item) => item.id === "other_expense"
        )!;

        return {
          id,
          name: category?.name ?? fallback.name,
          amount,
          percentage: totalExpense > 0 ? (amount / totalExpense) * 100 : 0,
          color: category?.color ?? fallback.color,
          icon: category?.icon ?? fallback.icon
        };
      })
      .sort((a, b) => b.amount - a.amount);

    const insights: DashboardInsight[] = [];

    if (currentTotals.income > 0) {
      insights.push({
        id: "monthly-savings",
        title: monthlySavings >= 0 ? "Savings summary" : "Spending alert",
        description: monthlySavings >= 0
          ? `You have saved ${savingsRate.toFixed(1)}% of your income in ${selectedMonthLabel}.`
          : `Your expenses exceeded your income in ${selectedMonthLabel} by ₹${(Math.abs(monthlySavings) / 100).toFixed(2)}.`,
        type: monthlySavings >= 0 ? "success" : "warning"
      });
    }

    return {
      summary: {
        totalBalance,
        monthlyIncome: currentTotals.income,
        monthlyExpense: currentTotals.expense,
        monthlySavings,
        incomeChange: getPercentageChange(
          currentTotals.income,
          previousTotals.income
        ),
        expenseChange: getPercentageChange(
          currentTotals.expense,
          previousTotals.expense
        ),
        savingsRate
      },
      chart,
      categories,
      budgets: [],
      insights,
      recentTransactions
    };
  }, [accounts, transactions, selectedMonth]);
}
