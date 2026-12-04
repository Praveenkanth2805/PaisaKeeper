import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  CalendarDays, CreditCard, FileText, ArrowLeftRight, Pencil, Trash2, Wallet
} from "lucide-react-native";
import { AppHeader } from "@/components/common/AppHeader";
import { AppText } from "@/components/common/AppText";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useTheme } from "@/hooks/useTheme";
import { useTransactionStore } from "@/store/transaction.store";
import { useAccountStore } from "@/store/account.store";
import { formatCurrency } from "@/utils/currency";
import { formatDate } from "@/utils/date";

const paymentLabels: Record<string, string> = {
  cash: "Cash",
  upi: "UPI",
  card: "Card",
  net_banking: "Net banking",
  bank_transfer: "Bank transfer",
  other: "Other"
};

export default function TransactionDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const transaction = useTransactionStore((state) =>
    state.transactions.find((item) => item.id === id && !item.deletedAt)
  );
  const deleteTransaction = useTransactionStore((state) => state.deleteTransaction);
  const accounts = useAccountStore((state) => state.accounts);
  const hydrateAccounts = useAccountStore((state) => state.hydrate);

  useEffect(() => {
    void hydrateAccounts().catch(() => {});
  }, [hydrateAccounts]);

  async function handleDelete() {
    try {
      setDeleting(true);
      await deleteTransaction(id);
      setShowDeleteConfirm(false);
      router.replace("/(tabs)/transactions");
    } catch (error) {
      Alert.alert(
        "Delete failed",
        error instanceof Error ? error.message : "Unable to delete transaction."
      );
    } finally {
      setDeleting(false);
    }
  }

  if (!transaction) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <AppHeader title="Transaction" showBack />
        </View>
        <View style={styles.empty}>
          <AppText size={16} variant="semibold">Transaction not found</AppText>
          <AppText size={13} color={colors.textSecondary}>
            This transaction may have been deleted.
          </AppText>
        </View>
      </SafeAreaView>
    );
  }

  const sourceAccount = accounts.find((account) => account.id === transaction.accountId);
  const destinationAccount = accounts.find((account) => account.id === transaction.destinationAccountId);
  const isIncome = transaction.type === "income";
  const isTransfer = transaction.type === "transfer";
  const amountColor = isIncome ? colors.income : isTransfer ? colors.primary : colors.expense;
  const amountPrefix = isIncome ? "+" : isTransfer ? "" : "−";

  const editTransaction = () => {
    router.push({ pathname: "/transactions/edit/[id]", params: { id } });
  };

  return (
    <SafeAreaView edges={["top"]} style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <AppHeader
          title="Transaction details"
          subtitle={transaction.title}
          showBack
          right={
            <Pressable
              onPress={editTransaction}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Edit transaction"
            >
              <Pencil size={20} color={colors.primary} />
            </Pressable>
          }
        />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.amountCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText size={12} color={colors.textSecondary}>
            {isIncome ? "Income" : isTransfer ? "Transfer" : "Expense"}
          </AppText>
          <AppText size={30} variant="bold" color={amountColor}>
            {amountPrefix}{formatCurrency(transaction.amount)}
          </AppText>
          <AppText size={14} variant="semibold">{transaction.title}</AppText>
        </View>

        <View style={[styles.detailsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <DetailRow
            icon={<CalendarDays size={18} color={colors.textSecondary} />}
            label="Date"
            value={formatDate(transaction.transactionDate, "dd MMM yyyy, hh:mm a")}
          />

          {!isTransfer && (
            <DetailRow
              icon={<FileText size={18} color={colors.textSecondary} />}
              label="Category"
              value={`${transaction.categoryName ?? "Uncategorized"}${transaction.categoryDetail ? ` · ${transaction.categoryDetail}` : ""}`}
            />
          )}

          <DetailRow
            icon={<Wallet size={18} color={colors.textSecondary} />}
            label={isTransfer ? "From account" : "Account"}
            value={sourceAccount?.name ?? "Account unavailable"}
          />

          {isTransfer && (
            <DetailRow
              icon={<ArrowLeftRight size={18} color={colors.textSecondary} />}
              label="To account"
              value={destinationAccount?.name ?? "Account unavailable"}
            />
          )}

          <DetailRow
            icon={<CreditCard size={18} color={colors.textSecondary} />}
            label="Payment method"
            value={paymentLabels[transaction.paymentMethod] ?? "Other"}
          />

          {transaction.description ? (
            <DetailRow
              icon={<FileText size={18} color={colors.textSecondary} />}
              label="Note"
              value={transaction.description}
            />
          ) : null}

          {transaction.isRecurring && (
            <DetailRow
              icon={<CalendarDays size={18} color={colors.textSecondary} />}
              label="Recurring"
              value="Yes"
            />
          )}
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={editTransaction}
            style={[styles.editButton, { backgroundColor: colors.primary }]}
          >
            <Pencil size={17} color="#FFFFFF" />
            <AppText color="#FFFFFF" variant="semibold">Edit transaction</AppText>
          </Pressable>

          <Pressable
            onPress={() => setShowDeleteConfirm(true)}
            style={[styles.deleteButton, { borderColor: colors.border }]}
          >
            <Trash2 size={17} color={colors.expense} />
            <AppText color={colors.expense} variant="semibold">Delete</AppText>
          </Pressable>
        </View>
      </ScrollView>

      <ConfirmModal
        visible={showDeleteConfirm}
        title="Delete transaction?"
        message="This transaction will be removed from your transaction history. Your account balance will be recalculated."
        confirmText="Delete"
        loading={deleting}
        variant="danger"
        icon="trash"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </SafeAreaView>
  );
}

function DetailRow({
  icon,
  label,
  value
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  const { colors } = useTheme();

  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>{icon}</View>
      <View style={styles.detailText}>
        <AppText size={11} color={colors.textSecondary}>{label}</AppText>
        <AppText size={13} variant="medium">{value}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 12 },
  content: { paddingHorizontal: 20, paddingBottom: 28, gap: 14 },
  amountCard: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 22,
    alignItems: "center",
    gap: 8
  },
  detailsCard: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16
  },
  detailRow: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    paddingVertical: 10
  },
  detailIcon: { width: 34, alignItems: "center" },
  detailText: { flex: 1, gap: 4 },
  actions: { gap: 10 },
  editButton: {
    minHeight: 52,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9
  },
  deleteButton: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  }
});