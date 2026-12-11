import React, { useCallback, useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  RefreshControl,
  Image, 
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Bell, Plus, ArrowDownLeft, Wallet , ChevronLeft, ChevronRight } from "lucide-react-native";
import { AppText } from "@/components/common/AppText";
import { IconButton } from "@/components/common/IconButton";
import { BalanceCard } from "@/components/dashboard/BalanceCard";
import { SummaryCard } from "@/components/dashboard/SummaryCard";
import { IncomeExpenseChart } from "@/components/dashboard/IncomeExpenseChart";
import { CategoryBreakdown } from "@/components/dashboard/CategoryBreakdown";
import { BudgetProgress } from "@/components/dashboard/BudgetProgress";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { InsightCard } from "@/components/dashboard/InsightCard";
import { useDashboard } from "@/features/dashboard/hooks/useDashboard";
import { useTheme } from "@/hooks/useTheme";
import { spacing } from "@/theme";

export default function DashboardScreen() {
  const { colors } = useTheme();
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const dashboard = useDashboard(selectedMonth);
  const currentMonth = new Date();
  const isCurrentMonth = selectedMonth.getFullYear() === currentMonth.getFullYear() && selectedMonth.getMonth() === currentMonth.getMonth();
  const monthLabel = selectedMonth.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  }, []);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={[styles.brandIconWrapper, { backgroundColor: colors.primary }]}>
  <Image source={require("../../assets/icons/notification.png")} style={styles.brandIcon} resizeMode="contain" />
</View>
            <View style={styles.greeting}>
              <AppText size={12} color={colors.textSecondary}>
                Welcome back
              </AppText>
              <AppText size={19} variant="bold">PaisaKeeper</AppText>
            </View>
          </View>
          <View style={styles.headerActions}>
            <IconButton
              label="Notifications"
              onPress={() => router.push("/notifications")}
              icon={<Bell size={19} color={colors.text} />}
            />
          </View>
        </View>

        <View style={styles.section}>
          <BalanceCard
            balance={dashboard.summary.totalBalance}
            income={dashboard.summary.monthlyIncome}
            expense={dashboard.summary.monthlyExpense}
          />
        </View>

        <View style={styles.quickActions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/transactions/add")}
            style={[styles.quickAction, { backgroundColor: colors.primary }]}
          >
            <Plus color="#FFFFFF" size={19} />
            <AppText color="#FFFFFF" size={13} variant="semibold">
              Add transaction
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/accounts")}
            style={[
              styles.quickAction,
              styles.secondaryAction,
              { backgroundColor: colors.surface, borderColor: colors.border }
            ]}
          >
            <Wallet color={colors.primary} size={18} />
            <AppText size={13} variant="semibold" color={colors.text}>
              Accounts
            </AppText>
          </Pressable>
        </View>

        <View style={styles.section}>
                    <View style={styles.sectionHeader}>
            <AppText size={17} variant="bold">Monthly overview</AppText>
            <View style={styles.monthSelector}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous month"
                onPress={() => setSelectedMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}
                hitSlop={8}
                style={styles.monthArrowButton}
              >
                <ChevronLeft size={19} color={colors.text} />
              </Pressable>
              <AppText size={12} color={colors.textSecondary}>
                {monthLabel}
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next month"
                disabled={isCurrentMonth}
                onPress={() => setSelectedMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}
                hitSlop={8}
                style={[styles.monthArrowButton, isCurrentMonth && styles.monthArrowDisabled]}
              >
                <ChevronRight size={19} color={isCurrentMonth ? colors.textMuted : colors.text} />
              </Pressable>
            </View>
          </View>
          <View style={styles.summaryGrid}>
            <SummaryCard
              title="Income"
              amount={dashboard.summary.monthlyIncome}
              change={dashboard.summary.incomeChange}
              type="income"
            />
            <SummaryCard
              title="Expense"
              amount={dashboard.summary.monthlyExpense}
              change={dashboard.summary.expenseChange}
              type="expense"
            />
          </View>
          <View style={styles.savingsCard}>
            <SummaryCard
              title="Monthly savings"
              amount={dashboard.summary.monthlySavings}
              change={dashboard.summary.savingsRate}
              type="savings"
            />
          </View>
        </View>

        <View style={styles.section}>
          <IncomeExpenseChart data={dashboard.chart} />
        </View>

        <View style={styles.section}>
          <CategoryBreakdown categories={dashboard.categories} monthLabel={monthLabel} />
        </View>
        
        {dashboard.budgets.length > 0 && (
        <View style={styles.section}>
          <BudgetProgress budgets={dashboard.budgets} />
        </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText size={17} variant="bold">Money insights</AppText>
            <ArrowDownLeft size={18} color={colors.income} />
          </View>
          <View style={styles.insights}>
            {dashboard.insights.map((insight) => (
              <InsightCard key={insight.id} insight={insight} />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <RecentTransactions
            transactions={dashboard.recentTransactions}
            onViewAll={() => router.push("/(tabs)/transactions")}
          />
        </View>

        <View style={styles.footer}>
          <AppText color={colors.textMuted} size={11}>
            PaisaKeeper · Your Money. Your Control.
          </AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 22
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11
  },
  brandIconWrapper: {
  width: 51,
  height: 51,
  borderRadius: 15,
  alignItems: "center",
  justifyContent: "center",
},
  brandIcon: {
    width: 43,
    height: 43,
  },
  greeting: {
    gap: 3
  },
  headerActions: {
    flexDirection: "row",
    gap: 9
  },
  section: {
    marginBottom: 20
  },
  quickActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    marginBottom: 22
  },
  quickAction: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  },
  secondaryAction: {
    borderWidth: 1
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12
  },
  monthSelector: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5
  },
  monthArrowButton: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center"
  },
  monthArrowDisabled: {
    opacity: 0.35
  },
  summaryGrid: {
    flexDirection: "row",
    gap: 10
  },
  savingsCard: {
    marginTop: 10
  },
  insights: {
    gap: 10
  },
  footer: {
    alignItems: "center",
    paddingTop: 4
  }
});
