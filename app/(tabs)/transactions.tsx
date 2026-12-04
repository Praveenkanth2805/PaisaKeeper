import { useMemo, useState } from "react";
import {
  Alert,
  View,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Plus, Search, ArrowDownLeft, ArrowUpRight, ArrowLeftRight } from "lucide-react-native";
import { AppHeader } from "@/components/common/AppHeader";
import { AppText } from "@/components/common/AppText";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { TransactionItem } from "@/components/transactions/TransactionItem";
import { TransactionActionSheet } from "@/components/transactions/TransactionActionSheet";
import { useTransactions } from "@/features/transactions/hooks/useTransactions";
import type { TransactionFilter } from "@/features/transactions/transaction.types";
import type { Transaction } from "@/types/transaction.types";
import { useTransactionStore } from "@/store/transaction.store";
import { useTheme } from "@/hooks/useTheme";

const filters: {
  label: string;
  value: TransactionFilter;
  icon?: typeof ArrowDownLeft;
}[] = [
  { label: "All", value: "all" },
  { label: "Income", value: "income", icon: ArrowDownLeft },
  { label: "Expense", value: "expense", icon: ArrowUpRight },
  { label: "Transfer", value: "transfer", icon: ArrowLeftRight }
];

export default function TransactionsScreen() {
  const { colors } = useTheme();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<TransactionFilter>("all");
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const deleteTransaction = useTransactionStore((state) => state.deleteTransaction);
  const { transactions, allTransactions } = useTransactions(search, filter);

  const counts = useMemo(() => ({
    all: allTransactions.length,
    income: allTransactions.filter((item) => item.type === "income").length,
    expense: allTransactions.filter((item) => item.type === "expense").length,
    transfer: allTransactions.filter((item) => item.type === "transfer").length
  }), [allTransactions]);

  async function handleDelete() {
    if (!selectedTransaction) return;

    try {
      setDeleting(true);
      await deleteTransaction(selectedTransaction.id);
      setShowDeleteConfirm(false);
      setSelectedTransaction(null);
    } catch (error) {
      Alert.alert(
        "Delete failed",
        error instanceof Error ? error.message : "Unable to delete transaction."
      );
    } finally {
      setDeleting(false);
    }
  }

  function openDetails(transaction: Transaction) {
    router.push({
      pathname: "/transactions/[id]",
      params: { id: transaction.id }
    });
  }

  function openEdit() {
    if (!selectedTransaction) return;

    const id = selectedTransaction.id;
    setSelectedTransaction(null);
    router.push({
      pathname: "/transactions/edit/[id]",
      params: { id }
    });
  }

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <View style={styles.header}>
        <AppHeader
          title="Transactions"
          subtitle={`${counts.all} transactions recorded`}
        />
      </View>

      <View style={styles.searchContainer}>
        <View style={[
          styles.searchBox,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border
          }
        ]}>
          <Search size={19} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search transactions..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
            returnKeyType="search"
          />
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
        style={{ flexGrow: 0 }}
      >
        <View style={[
          styles.filterGroup,
          { backgroundColor: colors.surfaceSecondary }
        ]}>
          {filters.map((item) => {
            const selected = filter === item.value;
            const Icon = item.icon;

            return (
              <Pressable
                key={item.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setFilter(item.value)}
                style={[
                  styles.filter,
                  selected && {
                    backgroundColor: colors.surface,
                    borderColor: colors.border
                  }
                ]}
              >
                {Icon && (
                  <Icon
                    size={14}
                    color={selected ? colors.primary : colors.textSecondary}
                  />
                )}
                <AppText
                  size={12}
                  variant={selected ? "bold" : "medium"}
                  color={selected ? colors.primary : colors.textSecondary}
                >
                  {item.label}
                </AppText>
                <View style={[
                  styles.count,
                  {
                    backgroundColor: selected
                      ? colors.primarySoft
                      : "transparent"
                  }
                ]}>
                  <AppText
                    size={10}
                    variant="semibold"
                    color={selected ? colors.primary : colors.textMuted}
                  >
                    {counts[item.value]}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        style={{ flex: 1 }}
      >
        <View style={styles.listHeader}>
          <AppText size={14} variant="semibold">
            {filter === "all" ? "All transactions" :
              filter === "income" ? "Income" :
              filter === "expense" ? "Expenses" : "Transfers"}
          </AppText>
          <AppText size={11} color={colors.textSecondary}>
            {transactions.length} results
          </AppText>
        </View>

        {transactions.length === 0 ? (
          <View style={[
            styles.empty,
            { backgroundColor: colors.surface, borderColor: colors.border }
          ]}>
            <View style={[
              styles.emptyIcon,
              { backgroundColor: colors.surfaceSecondary }
            ]}>
              <Search size={24} color={colors.textMuted} />
            </View>
            <AppText size={15} variant="semibold">No transactions found</AppText>
            <AppText color={colors.textSecondary} size={12}>
              Try another filter or add a transaction.
            </AppText>
          </View>
        ) : (
          <View style={[
            styles.transactionGroup,
            { backgroundColor: colors.surface, borderColor: colors.border }
          ]}>
            {transactions.map((transaction, index) => (
              <View key={transaction.id} style={styles.transactionRow}>
                <TransactionItem
                  transaction={transaction}
                  onPress={() => openDetails(transaction)}
                  onLongPress={() => setSelectedTransaction(transaction)}
                  onMore={() => setSelectedTransaction(transaction)}
                />
                {index < transactions.length - 1 && (
                  <View style={[
                    styles.divider,
                    { backgroundColor: colors.border }
                  ]} />
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={[styles.bottomAction, { backgroundColor: colors.background }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add transaction"
          onPress={() => router.push("/transactions/add")}
          style={[styles.addTransactionButton, { backgroundColor: colors.primary }]}
        >
          <Plus color="#FFFFFF" size={20} />
          <AppText color="#FFFFFF" variant="semibold" size={14}>
            Add Transaction
          </AppText>
        </Pressable>
      </View>

      <TransactionActionSheet
        visible={!!selectedTransaction && !showDeleteConfirm}
        onClose={() => setSelectedTransaction(null)}
        onEdit={openEdit}
        onDelete={() => setShowDeleteConfirm(true)}
      />

      <ConfirmModal
        visible={showDeleteConfirm}
        title="Delete transaction?"
        message="This transaction will be removed from your transaction history. Your account balance will be recalculated."
        confirmText="Delete"
        loading={deleting}
        variant="danger"
        icon="trash"
        onConfirm={handleDelete}
        onCancel={() => {
          setShowDeleteConfirm(false);
          setSelectedTransaction(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12
  },
  bottomAction: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12
  },
  addTransactionButton: {
    height: 54,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginTop: 14
  },
  searchBox: {
    height: 48,
    borderWidth: 1,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    gap: 11
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0
  },
  filters: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10
  },
  filterGroup: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    padding: 4,
    gap: 3
  },
  filter: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "transparent"
  },
  count: {
    minWidth: 18,
    height: 18,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3
  },
  list: {
    paddingHorizontal: 20,
    paddingTop: 2,
    paddingBottom: 16
  },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10
  },
  transactionGroup: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 13,
    overflow: "hidden"
  },
  transactionRow: { paddingVertical: 1 },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 54
  },
  empty: {
    minHeight: 220,
    borderWidth: 1,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 20
  },
  emptyIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4
  }
});