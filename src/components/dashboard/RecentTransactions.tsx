import { View, Pressable, StyleSheet } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { AppText } from "@/components/common/AppText";
import { TransactionList } from "@/components/transactions/TransactionList";
import { useTheme } from "@/hooks/useTheme";
import type { Transaction } from "@/types/transaction.types";

type Props = {
  transactions: Transaction[];
  onViewAll: () => void;
};

export function RecentTransactions({ transactions, onViewAll }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <AppText size={17} variant="bold">Recent activity</AppText>
        <Pressable
          onPress={onViewAll}
          accessibilityRole="button"
          accessibilityLabel="View all transactions"
          style={styles.viewAll}
        >
          <AppText size={12} color={colors.primary} variant="semibold">
            View all
          </AppText>
          <ChevronRight size={15} color={colors.primary} />
        </Pressable>
      </View>
      <TransactionList transactions={transactions} title="Transactions" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  viewAll: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2
  }
});