import { Pressable, StyleSheet, View } from "react-native";
import {
  Utensils, ShoppingBag, Car, Receipt, BriefcaseBusiness, Gift,
  CircleEllipsis, GraduationCap, HeartPulse, Clapperboard, MoreHorizontal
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
  onPress?: () => void;
  onLongPress?: () => void;
  onMore?: () => void;
};

export function TransactionItem({ transaction, onPress, onLongPress, onMore }: Props) {
  const { colors } = useTheme();
  const Icon = iconMap[transaction.categoryIcon ?? "circle-ellipsis"] ?? CircleEllipsis;
  const isIncome = transaction.type === "income";
  const isTransfer = transaction.type === "transfer";
  const amountColor = isIncome ? colors.income : isTransfer ? colors.primary : colors.expense;
  const amountPrefix = isIncome ? "+" : isTransfer ? "" : "−";

  return (
    <Pressable
      disabled={!onPress && !onLongPress}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      accessibilityRole={onPress ? "button" : undefined}
      style={styles.container}
    >
      <View style={[styles.icon, {
        backgroundColor: transaction.categoryColor
          ? `${transaction.categoryColor}18`
          : colors.surfaceSecondary
      }]}>
        <Icon size={19} color={transaction.categoryColor ?? colors.textSecondary} />
      </View>
      <View style={styles.details}>
        <AppText size={13} variant="semibold" numberOfLines={1}>{transaction.title}</AppText>
        <AppText size={11} color={colors.textSecondary}>
          {isTransfer ? "Transfer" : transaction.categoryName ?? "Uncategorized"}
          {transaction.categoryDetail ? ` · ${transaction.categoryDetail}` : ""}
          {" · "}{formatRelativeDate(transaction.transactionDate)}
        </AppText>
      </View>
      <AppText size={13} variant="semibold" color={amountColor}>
        {amountPrefix}{formatCurrency(transaction.amount)}
      </AppText>
      {onMore && (
        <Pressable
          onPress={(event) => {
            event.stopPropagation();
            onMore();
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`More actions for ${transaction.title}`}
          style={styles.moreButton}
        >
          <MoreHorizontal size={19} color={colors.textSecondary} />
        </Pressable>
      )}
    </Pressable>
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
  },
  moreButton: {
    width: 30,
    height: 38,
    alignItems: "center",
    justifyContent: "center"
  }
});
