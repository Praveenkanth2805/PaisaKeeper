import { useLocalSearchParams, router } from "expo-router";
import { Alert, View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import { TransactionForm } from "@/components/transactions/TransactionForm";
import { useTransactionStore } from "@/store/transaction.store";
import { useTheme } from "@/hooks/useTheme";
import { AppText } from "@/components/common/AppText";

export default function TransactionDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();

  const transaction = useTransactionStore((state) =>
    state.transactions.find((item) => item.id === id && !item.deletedAt)
  );

  const updateTransaction = useTransactionStore(
    (state) => state.updateTransaction
  );

  const deleteTransaction = useTransactionStore(
    (state) => state.deleteTransaction
  );

  function handleDelete() {
    Alert.alert(
      "Delete transaction",
      "Are you sure you want to delete this transaction?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteTransaction(id);
            router.replace("/(tabs)/activity");
          }
        }
      ]
    );
  }

  if (!transaction) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <View style={styles.header}>
          <AppHeader title="Transaction" showBack />
        </View>
        <View style={styles.notFound}>
          <AppText size={16} variant="semibold">Transaction not found</AppText>
          <AppText size={13} color={colors.textSecondary}>
            This transaction may have been deleted.
          </AppText>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={styles.header}>
        <AppHeader
          title="Edit transaction"
          subtitle="Update transaction details"
          showBack
        />
      </View>

      <TransactionForm
        key={transaction.id}
        initialTransaction={transaction}
        submitLabel="Save changes"
        onSubmit={(input) => {
          updateTransaction(id, input);
          router.replace("/(tabs)/activity");
        }}
      />

      <View style={styles.deleteButton}>
        <AppText
          color={colors.expense}
          size={14}
          variant="semibold"
          onPress={handleDelete}
        >
          Delete transaction
        </AppText>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12
  },
  notFound: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  },
  deleteButton: {
    alignItems: "center",
    paddingVertical: 15
  }
});