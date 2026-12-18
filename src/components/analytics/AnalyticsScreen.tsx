import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  BriefcaseBusiness,
  Car,
  ChartNoAxesCombined,
  CircleEllipsis,
  Clapperboard,
  Gift,
  GraduationCap,
  HeartPulse,
  Receipt,
  ShoppingBag,
  Store,
  Utensils,
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react-native";
import { AppText } from "@/components/common/AppText";
import { AppCard } from "@/components/common/AppCard";
import { LoadingView } from "@/components/common/LoadingView";
import { useTheme } from "@/hooks/useTheme";
import { useTransactionStore } from "@/store/transaction.store";
import { useAccountStore } from "@/store/account.store";
import { useCategoryStore } from "@/store/category.store";
import { formatCurrency } from "@/utils/currency";

const categoryIcons = {
  utensils: Utensils,
  car: Car,
  "shopping-bag": ShoppingBag,
  receipt: Receipt,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  clapperboard: Clapperboard,
  "circle-ellipsis": CircleEllipsis,
  "briefcase-business": BriefcaseBusiness,
  store: Store,
  "chart-no-axes-combined": ChartNoAxesCombined,
  gift: Gift,
};

type MonthlyData = {
  label: string;
  income: number;
  expense: number;
};

export default function AnalyticsScreen() {
  const { colors } = useTheme();

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    null,
  );

  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );

  const accounts = useAccountStore((state) => state.accounts);
  const isAccountsHydrated = useAccountStore((state) => state.isHydrated);
  const hydrateAccounts = useAccountStore((state) => state.hydrate);

  const activeAccounts = useMemo(
    () => accounts.filter((account) => !account.isArchived),
    [accounts],
  );
  const transactions = useTransactionStore((state) => state.transactions);
  const isTransactionsLoading = useTransactionStore((state) => state.isLoading);
  const isTransactionsHydrated = useTransactionStore(
    (state) => state.isHydrated,
  );
  const hydrateTransactions = useTransactionStore((state) => state.hydrate);

  const categories = useCategoryStore((state) => state.categories);
  const isCategoriesLoading = useCategoryStore((state) => state.isLoading);
  const isCategoriesHydrated = useCategoryStore((state) => state.isHydrated);
  const hydrateCategories = useCategoryStore((state) => state.hydrate);

  useEffect(() => {
    if (!isTransactionsHydrated) {
      void hydrateTransactions().catch(() => {});
    }

    if (!isCategoriesHydrated) {
      void hydrateCategories().catch(() => {});
    }

    if (!isAccountsHydrated) {
      void hydrateAccounts().catch(() => {});
    }
  }, [
    isTransactionsHydrated,
    isCategoriesHydrated,
    isAccountsHydrated,
    hydrateTransactions,
    hydrateCategories,
    hydrateAccounts,
  ]);

  const analytics = useMemo(() => {
    const activeTransactions = transactions.filter((item) => !item.deletedAt);

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const currentMonthTransactions = activeTransactions.filter((item) => {
      const date = new Date(item.transactionDate);

      return (
        !Number.isNaN(date.getTime()) &&
        date.getMonth() === currentMonth &&
        date.getFullYear() === currentYear
      );
    });

    const income = currentMonthTransactions
      .filter((item) => item.type === "income")
      .reduce((total, item) => total + item.amount, 0);

    const expense = currentMonthTransactions
      .filter((item) => item.type === "expense")
      .reduce((total, item) => total + item.amount, 0);

    const savings = income - expense;
    const savingsRate = income > 0 ? (savings / income) * 100 : 0;

    const categoryTransactions = currentMonthTransactions.filter(
      (item) =>
        item.type === "expense" &&
        item.categoryId !== null &&
        (selectedAccountId === null || item.accountId === selectedAccountId),
    );

    const categoryExpenseTotal = categoryTransactions.reduce(
      (total, item) => total + item.amount,
      0,
    );

    const categoryAmounts = new Map<string, number>();

    categoryTransactions.forEach((item) => {
      const categoryId = item.categoryId;
      if (!categoryId) return;

      categoryAmounts.set(
        categoryId,
        (categoryAmounts.get(categoryId) ?? 0) + item.amount,
      );
    });

    const categoryMap = new Map(
      categories
        .filter((category) => category.type === "expense")
        .map((category) => [category.id, category]),
    );

    const categoryTotals = Array.from(categoryAmounts.entries())
      .map(([categoryId, amount]) => {
        const category = categoryMap.get(categoryId);

        return {
          id: categoryId,
          name: category?.name ?? "Deleted category",
          icon: category?.icon ?? "circle-ellipsis",
          color: category?.color ?? colors.textSecondary,
          amount,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    const monthlyTrend: MonthlyData[] = [];

    for (let offset = 5; offset >= 0; offset--) {
      const date = new Date(currentYear, currentMonth - offset, 1);
      const month = date.getMonth();
      const year = date.getFullYear();

      const monthTransactions = activeTransactions.filter((item) => {
        const transactionDate = new Date(item.transactionDate);

        return (
          !Number.isNaN(transactionDate.getTime()) &&
          transactionDate.getMonth() === month &&
          transactionDate.getFullYear() === year
        );
      });

      monthlyTrend.push({
        label: date.toLocaleDateString("en-IN", {
          month: "short",
        }),
        income: monthTransactions
          .filter((item) => item.type === "income")
          .reduce((total, item) => total + item.amount, 0),
        expense: monthTransactions
          .filter((item) => item.type === "expense")
          .reduce((total, item) => total + item.amount, 0),
      });
    }

    const totalIncome = activeTransactions
      .filter((item) => item.type === "income")
      .reduce((total, item) => total + item.amount, 0);

    const totalExpense = activeTransactions
      .filter((item) => item.type === "expense")
      .reduce((total, item) => total + item.amount, 0);

    return {
      income,
      expense,
      savings,
      savingsRate,
      categoryTotals,
      categoryExpenseTotal,
      categoryTransactions,
      monthlyTrend,
      totalIncome,
      totalExpense,
      transactionCount: currentMonthTransactions.length,
    };
  }, [transactions, categories, colors.textSecondary, selectedAccountId]);

  const accountNameMap = useMemo(
    () => new Map(accounts.map((account) => [account.id, account.name])),
    [accounts],
  );

  const selectedCategoryTransactions = useMemo(
    () =>
      analytics.categoryTransactions
        .filter(
          (transaction) =>
            selectedCategoryId === null ||
            transaction.categoryId === selectedCategoryId,
        )
        .sort(
          (a, b) =>
            new Date(b.transactionDate).getTime() -
            new Date(a.transactionDate).getTime(),
        ),
    [analytics.categoryTransactions, selectedCategoryId],
  );

  const maxMonthlyValue = Math.max(
    ...analytics.monthlyTrend.flatMap((item) => [item.income, item.expense]),
    1,
  );

  const currentMonthLabel = new Date().toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const isLoading =
    (!isTransactionsHydrated && isTransactionsLoading) ||
    (!isCategoriesHydrated && isCategoriesLoading);

  const handleRefresh = () => {
    void hydrateTransactions().catch(() => {});
    void hydrateCategories().catch(() => {});
  };

  if (
    (!isTransactionsHydrated && isTransactionsLoading) ||
    (!isCategoriesHydrated && isCategoriesLoading)
  ) {
    return <LoadingView />;
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <AppText size={12} color={colors.textSecondary}>
              Your financial overview
            </AppText>
            <AppText size={24} variant="bold">
              Analytics
            </AppText>
          </View>
          <View
            style={[styles.headerIcon, { backgroundColor: colors.primarySoft }]}
          >
            <ChartNoAxesCombined size={23} color={colors.primary} />
          </View>
        </View>

        <View style={styles.monthLabel}>
          <AppText size={13} variant="semibold">
            {currentMonthLabel}
          </AppText>
          <AppText size={11} color={colors.textSecondary}>
            {analytics.transactionCount} transactions
          </AppText>
        </View>

        <AppCard style={styles.mainCard}>
          <AppText size={13} color={colors.textSecondary}>
            Net savings this month
          </AppText>
          <AppText
            size={29}
            variant="bold"
            color={analytics.savings >= 0 ? colors.income : colors.expense}
          >
            {formatCurrency(analytics.savings)}
          </AppText>
          <View style={styles.savingsInfo}>
            <PiggyBank size={17} color={colors.primary} />
            <AppText size={12} color={colors.textSecondary}>
              {analytics.income > 0
                ? `${analytics.savingsRate.toFixed(1)}% savings rate`
                : "Add income transactions to calculate savings rate"}
            </AppText>
          </View>
        </AppCard>

        <View style={styles.summaryGrid}>
          <AppCard style={styles.summaryCard}>
            <View
              style={[
                styles.summaryIcon,
                { backgroundColor: colors.incomeSoft },
              ]}
            >
              <ArrowDownRight size={19} color={colors.income} />
            </View>
            <AppText size={12} color={colors.textSecondary}>
              Income
            </AppText>
            <AppText size={17} variant="bold">
              {formatCurrency(analytics.income, { compact: true })}
            </AppText>
          </AppCard>

          <AppCard style={styles.summaryCard}>
            <View
              style={[
                styles.summaryIcon,
                { backgroundColor: colors.expenseSoft },
              ]}
            >
              <ArrowUpRight size={19} color={colors.expense} />
            </View>
            <AppText size={12} color={colors.textSecondary}>
              Expenses
            </AppText>
            <AppText size={17} variant="bold">
              {formatCurrency(analytics.expense, { compact: true })}
            </AppText>
          </AppCard>
        </View>

        <AppCard style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View>
              <AppText size={16} variant="bold">
                Monthly comparison
              </AppText>
              <AppText size={11} color={colors.textSecondary}>
                Last 6 months
              </AppText>
            </View>
            <ChartNoAxesCombined size={19} color={colors.primary} />
          </View>

          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: colors.income }]}
              />
              <AppText size={11} color={colors.textSecondary}>
                Income
              </AppText>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: colors.expense }]}
              />
              <AppText size={11} color={colors.textSecondary}>
                Expense
              </AppText>
            </View>
          </View>

          <View style={styles.chart}>
            {analytics.monthlyTrend.map((month, index) => (
              <View key={`${month.label}-${index}`} style={styles.chartColumn}>
                <View style={styles.barGroup}>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: `${Math.max(
                            (month.income / maxMonthlyValue) * 100,
                            month.income > 0 ? 3 : 0,
                          )}%`,
                          backgroundColor: colors.income,
                        },
                      ]}
                    />
                  </View>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: `${Math.max(
                            (month.expense / maxMonthlyValue) * 100,
                            month.expense > 0 ? 3 : 0,
                          )}%`,
                          backgroundColor: colors.expense,
                        },
                      ]}
                    />
                  </View>
                </View>
                <AppText size={10} color={colors.textSecondary}>
                  {month.label}
                </AppText>
              </View>
            ))}
          </View>
        </AppCard>

        <AppCard style={styles.sectionCard}>
          <View className="gap-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 gap-1">
                <AppText size={17} variant="bold">
                  Spending by category
                </AppText>
                <AppText size={11} color={colors.textSecondary}>
                  Track where your money goes
                </AppText>
              </View>
              <View
                className="h-10 w-10 items-center justify-center rounded-xl"
                style={{ backgroundColor: colors.primarySoft }}
              >
                <Wallet size={20} color={colors.primary} />
              </View>
            </View>

            <View
              className="rounded-2xl p-4 gap-2"
              style={{ backgroundColor: colors.primarySoft }}
            >
              <AppText size={11} color={colors.textSecondary}>
                Total categorized spending
              </AppText>
              <AppText size={25} variant="bold">
                {formatCurrency(analytics.categoryExpenseTotal)}
              </AppText>
              <View className="flex-row items-center justify-between">
                <AppText size={11} color={colors.textSecondary}>
                  {analytics.categoryTotals.length} categories
                </AppText>
                <AppText size={11} color={colors.textSecondary}>
                  {analytics.categoryTransactions.length} transactions
                </AppText>
              </View>
            </View>

            <View className="gap-3">
              <View className="flex-row items-center justify-between">
                <AppText size={13} variant="semibold">
                  Select account
                </AppText>
                <AppText size={10} color={colors.textSecondary}>
                  {selectedAccountId
                    ? "Account selected"
                    : "All accounts"}
                </AppText>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.accountFilters}
              >
                <Pressable
                  onPress={() => {
                    setSelectedAccountId(null);
                    setSelectedCategoryId(null);
                  }}
                  className="rounded-full border px-4 py-2.5"
                  style={{
                    backgroundColor:
                      selectedAccountId === null
                        ? colors.primarySoft
                        : colors.surface,
                    borderColor:
                      selectedAccountId === null
                        ? colors.primary
                        : colors.border,
                  }}
                >
                  <AppText
                    size={12}
                    variant="semibold"
                    color={
                      selectedAccountId === null
                        ? colors.primary
                        : colors.textSecondary
                    }
                  >
                    Overall
                  </AppText>
                </Pressable>

                {activeAccounts.map((account) => {
                  const selected = selectedAccountId === account.id;

                  return (
                    <Pressable
                      key={account.id}
                      onPress={() => {
                        setSelectedAccountId(account.id);
                        setSelectedCategoryId(null);
                      }}
                      className="rounded-full border px-4 py-2.5"
                      style={{
                        backgroundColor: selected
                          ? colors.primarySoft
                          : colors.surface,
                        borderColor: selected
                          ? colors.primary
                          : colors.border,
                      }}
                    >
                      <AppText
                        size={12}
                        variant="semibold"
                        color={
                          selected ? colors.primary : colors.textSecondary
                        }
                      >
                        {account.name}
                      </AppText>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View className="gap-3">
              <AppText size={13} variant="semibold">
                Filter by category
              </AppText>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.accountFilters}
              >
                <Pressable
                  onPress={() => setSelectedCategoryId(null)}
                  className="rounded-full border px-4 py-2"
                  style={{
                    backgroundColor:
                      selectedCategoryId === null
                        ? colors.primary
                        : colors.surface,
                    borderColor:
                      selectedCategoryId === null
                        ? colors.primary
                        : colors.border,
                  }}
                >
                  <AppText
                    size={11}
                    variant="semibold"
                    color={
                      selectedCategoryId === null
                        ? "#FFFFFF"
                        : colors.textSecondary
                    }
                  >
                    All
                  </AppText>
                </Pressable>

                {analytics.categoryTotals.map((category) => {
                  const selected = selectedCategoryId === category.id;

                  return (
                    <Pressable
                      key={category.id}
                      onPress={() => setSelectedCategoryId(category.id)}
                      className="rounded-full border px-4 py-2"
                      style={{
                        backgroundColor: selected
                          ? colors.primary
                          : colors.surface,
                        borderColor: selected
                          ? colors.primary
                          : colors.border,
                      }}
                    >
                      <AppText
                        size={11}
                        variant="medium"
                        color={
                          selected ? "#FFFFFF" : colors.textSecondary
                        }
                      >
                        {category.name}
                      </AppText>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View className="gap-4">
              <View className="flex-row items-center justify-between">
                <AppText size={14} variant="bold">
                  Category breakdown
                </AppText>
                <AppText size={10} color={colors.textSecondary}>
                  Highest first
                </AppText>
              </View>

              {analytics.categoryTotals.length === 0 ? (
                <View className="items-center justify-center rounded-2xl py-8">
                  <Wallet size={30} color={colors.textSecondary} />
                  <AppText
                    size={12}
                    color={colors.textSecondary}
                  >
                    No expense data available for this selection.
                  </AppText>
                </View>
              ) : (
                analytics.categoryTotals.map((category) => {
                  const percentage =
                    analytics.categoryExpenseTotal > 0
                      ? (category.amount /
                          analytics.categoryExpenseTotal) *
                        100
                      : 0;

                  const Icon =
                    categoryIcons[
                      category.icon as keyof typeof categoryIcons
                    ] ?? CircleEllipsis;

                  const selected = selectedCategoryId === category.id;

                  return (
                    <Pressable
                      key={category.id}
                      onPress={() =>
                        setSelectedCategoryId(
                          selected ? null : category.id,
                        )
                      }
                      className="rounded-2xl border p-3.5 gap-3"
                      style={{
                        backgroundColor: selected
                          ? colors.primarySoft
                          : colors.surface,
                        borderColor: selected
                          ? colors.primary
                          : colors.border,
                      }}
                    >
                      <View className="flex-row items-center gap-3">
                        <View
                          className="h-11 w-11 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: `${category.color}20`,
                          }}
                        >
                          <Icon size={20} color={category.color} />
                        </View>

                        <View className="flex-1 gap-1">
                          <AppText size={13} variant="semibold">
                            {category.name}
                          </AppText>
                          <AppText
                            size={10}
                            color={colors.textSecondary}
                          >
                            {percentage.toFixed(1)}% of spending
                          </AppText>
                        </View>

                        <View className="items-end gap-1">
                          <AppText size={14} variant="bold">
                            {formatCurrency(category.amount, {
                              compact: true,
                            })}
                          </AppText>
                          <AppText
                            size={10}
                            color={colors.textSecondary}
                          >
                            {percentage.toFixed(1)}%
                          </AppText>
                        </View>
                      </View>

                      <View
                        className="h-2 overflow-hidden rounded-full"
                        style={{
                          backgroundColor: colors.surfaceSecondary,
                        }}
                      >
                        <View
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(percentage, 100)}%`,
                            backgroundColor: category.color,
                          }}
                        />
                      </View>
                    </Pressable>
                  );
                })
              )}
            </View>

            <View
              className="h-px"
              style={{ backgroundColor: colors.border }}
            />

            <View className="gap-3">
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <AppText size={14} variant="bold">
                    {selectedCategoryId
                      ? "Category transactions"
                      : "Recent transactions"}
                  </AppText>
                  <AppText size={10} color={colors.textSecondary}>
                    Your spending history
                  </AppText>
                </View>
                <View
                  className="rounded-full px-3 py-1.5"
                  style={{ backgroundColor: colors.primarySoft }}
                >
                  <AppText size={10} color={colors.primary}>
                    {selectedCategoryTransactions.length} items
                  </AppText>
                </View>
              </View>

              {selectedCategoryTransactions.length === 0 ? (
                <View className="items-center py-6">
                  <AppText size={12} color={colors.textSecondary}>
                    No transactions found for this selection.
                  </AppText>
                </View>
              ) : (
                selectedCategoryTransactions.map((transaction) => (
                  <View
                    key={transaction.id}
                    className="flex-row items-center gap-3 py-2"
                  >
                    <View
                      className="h-10 w-10 items-center justify-center rounded-xl"
                      style={{ backgroundColor: colors.expenseSoft }}
                    >
                      <ArrowUpRight
                        size={19}
                        color={colors.expense}
                      />
                    </View>

                    <View className="flex-1 gap-1">
                      <AppText
                        size={12}
                        variant="semibold"
                        numberOfLines={1}
                      >
                        {transaction.title}
                      </AppText>
                      <AppText
                        size={10}
                        color={colors.textSecondary}
                      >
                        {new Date(
                          transaction.transactionDate,
                        ).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                        {" · "}
                        {accountNameMap.get(transaction.accountId) ??
                          "Unknown account"}
                      </AppText>
                    </View>

                    <AppText
                      size={12}
                      variant="bold"
                      color={colors.expense}
                    >
                      -{formatCurrency(transaction.amount, {
                        compact: true,
                      })}
                    </AppText>
                  </View>
                ))
              )}
            </View>
          </View>
        </AppCard>

        <AppCard style={styles.sectionCard}>
          <AppText size={16} variant="bold">
            All-time overview
          </AppText>

          <View style={styles.overviewRow}>
            <View style={styles.overviewIcon}>
              <TrendingUp size={18} color={colors.income} />
            </View>
            <View style={styles.overviewText}>
              <AppText size={12} color={colors.textSecondary}>
                Total income
              </AppText>
              <AppText size={15} variant="semibold">
                {formatCurrency(analytics.totalIncome)}
              </AppText>
            </View>
          </View>

          <View style={styles.overviewRow}>
            <View style={styles.overviewIcon}>
              <TrendingDown size={18} color={colors.expense} />
            </View>
            <View style={styles.overviewText}>
              <AppText size={12} color={colors.textSecondary}>
                Total expenses
              </AppText>
              <AppText size={15} variant="semibold">
                {formatCurrency(analytics.totalExpense)}
              </AppText>
            </View>
          </View>

          <View style={styles.overviewRow}>
            <View style={styles.overviewIcon}>
              <Wallet size={18} color={colors.primary} />
            </View>
            <View style={styles.overviewText}>
              <AppText size={12} color={colors.textSecondary}>
                Net cash flow
              </AppText>
              <AppText
                size={15}
                variant="semibold"
                color={
                  analytics.totalIncome >= analytics.totalExpense
                    ? colors.income
                    : colors.expense
                }
              >
                {formatCurrency(analytics.totalIncome - analytics.totalExpense)}
              </AppText>
            </View>
          </View>
        </AppCard>

        <View style={styles.footer}>
          <AppText size={11} color={colors.textMuted}>
            Calculated from your recorded transactions
          </AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 22,
  },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  monthLabel: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  mainCard: {
    marginBottom: 12,
    gap: 9,
  },
  savingsInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  summaryGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    gap: 7,
  },
  summaryIcon: {
    width: 35,
    height: 35,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 3,
  },
  sectionCard: {
    marginBottom: 18,
    gap: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  legend: {
    flexDirection: "row",
    gap: 18,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chart: {
    height: 150,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "flex-end",
    gap: 8,
  },
  chartColumn: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
  },
  barGroup: {
    flex: 1,
    width: "100%",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "flex-end",
    gap: 4,
  },
  barTrack: {
    height: "100%",
    width: 12,
    justifyContent: "flex-end",
  },
  bar: {
    width: "100%",
    minHeight: 0,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  categoryItem: {
    gap: 9,
  },
  categoryTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  categoryName: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    flex: 1,
  },
  categoryIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryAmount: {
    alignItems: "flex-end",
    gap: 2,
  },
  progressTrack: {
    height: 7,
    borderRadius: 5,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 5,
  },
  emptyState: {
    paddingVertical: 18,
    alignItems: "center",
  },
  overviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  overviewIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: "rgba(128,128,128,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  overviewText: {
    flex: 1,
    gap: 3,
  },
  footer: {
    alignItems: "center",
    paddingTop: 3,
  },
  accountFilters: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 2,
  },
  accountChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 20,
  },
  filterSection: {
    gap: 10,
  },
  transactionSection: {
    gap: 14,
    marginTop: 8,
  },
  transactionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(128,128,128,0.25)",
  },
  transactionInfo: {
    flex: 1,
    gap: 5,
  },
  transactionMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  accountLabel: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
});
