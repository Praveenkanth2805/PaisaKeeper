import { View, StyleSheet } from "react-native";
import { AppCard } from "@/components/common/AppCard";
import { AppText } from "@/components/common/AppText";
import { useTheme } from "@/hooks/useTheme";
import type { BudgetData } from "@/features/dashboard/dashboard.types";
import { formatCurrency } from "@/utils/currency";
import { radius, spacing } from "@/theme";

type Props = {
  budgets: BudgetData[];
};

export function BudgetProgress({ budgets }: Props) {
  const { colors } = useTheme();

  return (
    <AppCard>
      <View style={styles.header}>
        <AppText size={16} variant="semibold">Budget overview</AppText>
        <AppText size={11} color={colors.textSecondary}>This month</AppText>
      </View>

      <View style={styles.list}>
        {budgets.map((budget) => {
          const percentage = budget.limit > 0
            ? (budget.spent / budget.limit) * 100
            : 0;
          const exceeded = percentage > 100;

          return (
            <View key={budget.id} style={styles.item}>
              <View style={styles.details}>
                <View style={[styles.icon, { backgroundColor: `${budget.color}18` }]}>
                  <View style={[styles.iconDot, { backgroundColor: budget.color }]} />
                </View>
                <View style={styles.nameGroup}>
                  <AppText size={13} variant="semibold">{budget.name}</AppText>
                  <AppText size={11} color={colors.textSecondary}>
                    {formatCurrency(budget.spent, { compact: true })} of {formatCurrency(budget.limit, { compact: true })}
                  </AppText>
                </View>
                <AppText
                  size={12}
                  variant="semibold"
                  color={exceeded ? colors.expense : colors.text}
                >
                  {Math.round(percentage)}%
                </AppText>
              </View>
              <View style={[styles.track, { backgroundColor: colors.surfaceSecondary }]}>
                <View
                  style={[
                    styles.progress,
                    {
                      width: `${Math.min(100, Math.max(0, percentage))}%`,
                      backgroundColor: exceeded ? colors.expense : budget.color
                    }
                  ]}
                />
              </View>
              {exceeded && (
                <AppText size={11} color={colors.expense}>
                  Budget exceeded by {formatCurrency(budget.spent - budget.limit)}
                </AppText>
              )}
            </View>
          );
        })}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between"
  },
  list: {
    marginTop: spacing.lg,
    gap: 19
  },
  item: {
    gap: 9
  },
  details: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  icon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  iconDot: {
    width: 9,
    height: 9,
    borderRadius: 5
  },
  nameGroup: {
    flex: 1,
    gap: 4
  },
  track: {
    height: 7,
    borderRadius: radius.full,
    overflow: "hidden"
  },
  progress: {
    height: "100%",
    borderRadius: radius.full
  }
});