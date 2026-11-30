
import { useState } from "react";
import { useLocalSearchParams, router } from "expo-router";
import { Alert, View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import { TransactionForm } from "@/components/transactions/TransactionForm";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useTransactionStore } from "@/store/transaction.store";
import { useTheme } from "@/hooks/useTheme";
import { AppText } from "@/components/common/AppText";

export default function TransactionDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const transaction = useTransactionStore((state) =>
    state.transactions.find((item) => item.id === id && !item.deletedAt)
  );

  const updateTransaction = useTransactionStore(
    (state) => state.updateTransaction
  );

  const deleteTransaction = useTransactionStore(
    (state) => state.deleteTransaction
  );

  async function handleDelete() {
    try {
      await deleteTransaction(id);
      setShowDeleteConfirm(false);
      router.replace("/(tabs)/activity");
    } catch (error) {
      Alert.alert(
        "Delete failed",
        error instanceof Error ? error.message : "Unable to delete transaction."
      );
    }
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
        onSubmit={async (input) => {
          await updateTransaction(id, input);
          router.replace("/(tabs)/activity");
        }}
        onDelete={() => setShowDeleteConfirm(true)}
      />

      <ConfirmModal
        visible={showDeleteConfirm}
        title="Delete transaction?"
        message="This transaction will be removed from your transaction history. Your account balance will be recalculated."
        confirmText="Delete"
        variant="danger"
        icon="trash"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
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
  }
});
