import { View, StyleSheet } from "react-native";
import {
  Utensils,
  ShoppingBag,
  Car,
  Receipt,
  BriefcaseBusiness,
  Gift,
  CircleEllipsis,
  GraduationCap,
  HeartPulse,
  Clapperboard
} from "lucide-react-native";
import { AppText } from "@/components/common/AppText";
import { useTheme } from "@/hooks/useTheme";
import type { Transaction } from "@/types/transaction.types";
import { formatCurrency } from "@/utils/currency";
import { formatRelativeDate } from "@/utils/date";

const iconMap: Record<string, React.ComponentType<any>> = {
  utensils: Utensils,
  "shopping-bag": ShoppingBag,
  car: Car,
  receipt: Receipt,
  "briefcase-business": BriefcaseBusiness,
  gift: Gift,
  "circle-ellipsis": CircleEllipsis,
  "graduation-cap": GraduationCap,
  "heart-pulse": HeartPulse,
  clapperboard: Clapperboard
};

type Props = {
  transaction: Transaction;
};

export function TransactionItem({ transaction }: Props) {
  const { colors } = useTheme();

  const iconName = transaction.categoryIcon ?? "circle-ellipsis";
  const Icon = iconMap[iconName] ?? CircleEllipsis;
  const categoryName = transaction.categoryName;
  const categoryColor = transaction.categoryColor;
  const categoryDetail = transaction.categoryDetail;
  const isIncome = transaction.type === "income";
  const isTransfer = transaction.type === "transfer";

  const amountColor = isIncome
    ? colors.income
    : isTransfer
      ? colors.primary
      : colors.expense;

  const amountPrefix = isIncome ? "+" : isTransfer ? "" : "−";

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.icon,
          {
            backgroundColor: categoryColor
              ? `${categoryColor}18`
              : colors.surfaceSecondary
          }
        ]}
      >
        <Icon
          size={19}
          color={categoryColor ?? colors.textSecondary}
        />
      </View>

      <View style={styles.details}>
        <AppText size={13} variant="semibold" numberOfLines={1}>
          {transaction.title}
        </AppText>
        <AppText size={11} color={colors.textSecondary}>
          {isTransfer ? "Transfer" : categoryName ?? "Uncategorized"}{categoryDetail ? ` · ${categoryDetail}` : ""} · {formatRelativeDate(transaction.transactionDate)}
        </AppText>
      </View>

      <AppText size={13} variant="semibold" color={amountColor}>
        {amountPrefix}{formatCurrency(transaction.amount)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 11
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center"
  },
  details: {
    flex: 1,
    gap: 5
  }
});