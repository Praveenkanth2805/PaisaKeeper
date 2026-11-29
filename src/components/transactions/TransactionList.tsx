import { View, StyleSheet } from "react-native";
import { AppCard } from "@/components/common/AppCard";
import { AppText } from "@/components/common/AppText";
import { TransactionItem } from "./TransactionItem";
import { useTheme } from "@/hooks/useTheme";
import type { Transaction } from "@/types/transaction.types";
import { spacing } from "@/theme";

type Props = {
  transactions: Transaction[];
  title?: string;
};

export function TransactionList({
  transactions,
  title = "Recent transactions"
}: Props) {
  const { colors } = useTheme();

  return (
    <AppCard>
      <View style={styles.header}>
        <AppText size={16} variant="semibold">{title}</AppText>
        <AppText size={11} color={colors.textSecondary}>
          {transactions.length} items
        </AppText>
      </View>

      {transactions.length === 0 ? (
        <View style={styles.empty}>
          <AppText color={colors.textSecondary} size={13}>
            No transactions yet.
          </AppText>
        </View>
      ) : (
        <View style={styles.list}>
          {transactions.map((transaction, index) => (
            <View key={transaction.id}>
              <TransactionItem transaction={transaction} />
              {index < transactions.length - 1 && (
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
              )}
            </View>
          ))}
        </View>
      )}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  list: {
    marginTop: spacing.sm
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 54
  },
  empty: {
    paddingVertical: 28,
    alignItems: "center"
  }
});