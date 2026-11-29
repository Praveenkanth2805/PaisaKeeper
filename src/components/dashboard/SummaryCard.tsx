import { View, StyleSheet } from "react-native";
import { ArrowDownLeft, ArrowUpRight, PiggyBank } from "lucide-react-native";
import { AppCard } from "@/components/common/AppCard";
import { AppText } from "@/components/common/AppText";
import { useTheme } from "@/hooks/useTheme";
import { formatCurrency } from "@/utils/currency";

type SummaryCardProps = {
  title: string;
  amount: number;
  change?: number;
  type: "income" | "expense" | "savings";
};

export function SummaryCard({ title, amount, change, type }: SummaryCardProps) {
  const { colors } = useTheme();

  const config = {
    income: {
      icon: ArrowDownLeft,
      color: colors.income,
      background: colors.incomeSoft
    },
    expense: {
      icon: ArrowUpRight,
      color: colors.expense,
      background: colors.expenseSoft
    },
    savings: {
      icon: PiggyBank,
      color: colors.primary,
      background: colors.primarySoft
    }
  }[type];

  const Icon = config.icon;

  return (
    <AppCard style={styles.card}>
      <View style={[styles.icon, { backgroundColor: config.background }]}>
        <Icon size={18} color={config.color} />
      </View>
      <AppText color={colors.textSecondary} size={12}>
        {title}
      </AppText>
      <AppText size={18} variant="bold">
        {formatCurrency(amount, { compact: true })}
      </AppText>
      {change !== undefined && (
        <AppText
          size={11}
          color={change >= 0 ? colors.income : colors.expense}
          variant="medium"
        >
          {change > 0 ? "+" : ""}{change}% vs last month
        </AppText>
      )}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 0,
    gap: 10
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center"
  }
});