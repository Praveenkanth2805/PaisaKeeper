
import { AppHeader } from "@/components/common/AppHeader";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { X } from "lucide-react-native";
import { financeRepository, type Budget } from "@/features/finance/finance.repository";
import { formatCurrency, rupeesToPaise } from "@/utils/currency";
import { EXPENSE_CATEGORIES } from "@/constants/categories";
import { evaluateBudgetAlerts } from "@/features/notifications/budget-alert.service";
import { useTheme } from "@/hooks/useTheme";
import type { useThemeStore } from "@/store/theme.store";

function getLocalMonthKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

const currentMonth = getLocalMonthKey(new Date());

const formatMonth = (month: string) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });

export default function BudgetsScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [spent, setSpent] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [formVisible, setFormVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [budgetToDelete, setBudgetToDelete] = useState<Budget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      const rows = await financeRepository.getBudgets(currentMonth);
      setBudgets(rows);
      const db = await (await import("@/database/client")).getDatabase();
      const totals: Record<string, number> = {};
      for (const budget of rows) {
        const row = await db.getFirstAsync<{ total: number | null }>(
          `SELECT COALESCE(SUM(amount), 0) AS total FROM transactions
           WHERE type = 'expense' AND deletedAt IS NULL
           AND categoryId = ? AND substr(transactionDate, 1, 7) = ?`,
          budget.categoryId,
          currentMonth
        );
        totals[budget.categoryId] = row?.total ?? 0;
      }
      setSpent(totals);
      await evaluateBudgetAlerts().catch(() => undefined);
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "Could not load budgets.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const closeForm = () => {
    if (saving) return;
    setFormVisible(false);
    setCategoryId("");
    setAmount("");
  };

  const addBudget = async () => {
    const value = Number(amount);
    if (!categoryId) {
      Alert.alert("Select category", "Choose a category for this budget.");
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      Alert.alert("Invalid amount", "Enter a valid monthly budget amount.");
      return;
    }

    const amountInPaise = rupeesToPaise(value);
    if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
      Alert.alert("Invalid amount", "The budget amount is too large.");
      return;
    }

    setSaving(true);
    try {
      await financeRepository.createBudget({
        categoryId,
        limitAmount: amountInPaise,
        month: currentMonth
      });
      setFormVisible(false);
      setCategoryId("");
      setAmount("");
      await load();
    } catch (error) {
      Alert.alert(
        "Unable to save budget",
        error instanceof Error && error.message.includes("UNIQUE")
          ? "A budget for this category already exists this month."
          : error instanceof Error
            ? error.message
            : "Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const removeBudget = (id: string) => {
    const selectedBudget = budgets.find((budget) => budget.id === id);
    if (selectedBudget) setBudgetToDelete(selectedBudget);
  };

  const confirmDeleteBudget = async () => {
    if (!budgetToDelete || deleting) return;

    setDeleting(true);
    try {
      await financeRepository.deleteBudget(budgetToDelete.id);
      setBudgetToDelete(null);
      await load();
    } catch (error) {
      Alert.alert(
        "Unable to delete",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setDeleting(false);
    }
  };
  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <AppHeader
          title="Budgets"
          subtitle={`Monthly spending limits · ${formatMonth(currentMonth)}`}
          showBack
        />

        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Your budgets</Text>
            <Text style={styles.sectionSubtitle}>Set limits for your spending</Text>
          </View>
          <Pressable style={styles.addButton} onPress={() => setFormVisible(true)}>
            <Text style={styles.addButtonText}>+ Add</Text>
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
        ) : budgets.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No budgets yet</Text>
            <Text style={styles.muted}>Add a monthly budget to keep your spending on track.</Text>
          </View>
        ) : (
          budgets.map((budget) => {
            const category = EXPENSE_CATEGORIES.find((item) => item.id === budget.categoryId);
            const value = spent[budget.categoryId] ?? 0;
            const ratio = value / budget.limitAmount;
            const percent = Math.round(ratio * 100);
            return (
              <View key={budget.id} style={styles.card}>
                <View style={styles.row}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemTitle}>{category?.name ?? budget.categoryId}</Text>
                    <Text style={styles.muted}>{percent}% used</Text>
                  </View>
                  <Pressable onPress={() => removeBudget(budget.id)} hitSlop={8}>
                    <Text style={styles.delete}>Delete</Text>
                  </Pressable>
                </View>
                <Text style={styles.amount}>
                  {formatCurrency(value)} / {formatCurrency(budget.limitAmount)}
                </Text>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.progress,
                      {
                        width: `${Math.min(percent, 100)}%`,
                        backgroundColor: ratio > 1 ? colors.expense : colors.income
                      }
                    ]}
                  />
                </View>
                {ratio > 1 && <Text style={styles.warning}>Budget exceeded</Text>}
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal
        visible={formVisible}
        transparent
        animationType="slide"
        onRequestClose={closeForm}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Pressable style={styles.modalBackdrop} onPress={closeForm} />
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Add budget</Text>
                <Text style={styles.modalSubtitle}>{formatMonth(currentMonth)}</Text>
              </View>
              <Pressable style={styles.closeButton} onPress={closeForm} disabled={saving} hitSlop={8}>
                <X size={18} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Choose category</Text>
              <View style={styles.categoryGrid}>
                {EXPENSE_CATEGORIES.map((category) => {
                  const selected = categoryId === category.id;
                  const alreadyExists = budgets.some((budget) => budget.categoryId === category.id);
                  return (
                    <Pressable
                      key={category.id}
                      disabled={alreadyExists || saving}
                      onPress={() => setCategoryId(category.id)}
                      style={[
                        styles.categoryButton,
                        selected && styles.categoryButtonActive,
                        alreadyExists && styles.categoryButtonDisabled
                      ]}
                    >
                      <Text style={[
                        styles.categoryText,
                        selected && styles.categoryTextActive,
                        alreadyExists && styles.disabledText
                      ]}>
                        {category.name}{alreadyExists ? " · Added" : ""}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.label}>Monthly limit (₹)</Text>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                editable={!saving}
                maxLength={12}
              />

              <Pressable
                style={[styles.primaryButton, saving && styles.disabledButton]}
                onPress={() => void addBudget()}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>Save budget</Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      <ConfirmModal
        visible={budgetToDelete !== null}
        title="Delete budget?"
        message="This will remove this month's budget. Your existing transactions will not be affected."
        confirmText="Delete budget"
        cancelText="Cancel"
        variant="danger"
        icon="trash"
        loading={deleting}
        onConfirm={confirmDeleteBudget}
        onCancel={() => {
          if (!deleting) setBudgetToDelete(null);
        }}
      />
    </SafeAreaView>
  );
}


const createStyles = (colors: ReturnType<typeof useThemeStore.getState>["colors"]) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    container: { padding: 20, paddingBottom: 40, backgroundColor: colors.background, flexGrow: 1 },
    sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
    sectionHeading: { flex: 1 },
    sectionTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
    sectionSubtitle: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
    addButton: { backgroundColor: colors.primarySoft, paddingHorizontal: 15, paddingVertical: 9, borderRadius: 12 },
    addButtonText: { color: colors.primary, fontSize: 13, fontWeight: "700" },
    loader: { marginTop: 30 },
    card: { backgroundColor: colors.surface, padding: 16, borderRadius: 18, marginBottom: 14 },
    row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    itemInfo: { flex: 1 },
    itemTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
    amount: { color: colors.text, marginTop: 12, marginBottom: 10, fontWeight: "600" },
    track: { height: 9, borderRadius: 9, backgroundColor: colors.surfaceSecondary, overflow: "hidden" },
    progress: { height: 9, borderRadius: 9 },
    muted: { color: colors.textSecondary, marginTop: 6, fontSize: 12 },
    delete: { color: colors.expense, fontWeight: "600", fontSize: 13 },
    warning: { color: colors.expense, fontSize: 12, fontWeight: "600", marginTop: 8 },
    emptyCard: { backgroundColor: colors.surface, borderRadius: 18, padding: 24, alignItems: "center" },
    emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
    modalOverlay: { flex: 1, justifyContent: "flex-end" },
    modalBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
    modalCard: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, maxHeight: "85%" },
    modalHandle: { width: 40, height: 4, borderRadius: 4, backgroundColor: colors.border, alignSelf: "center", marginBottom: 18 },
    modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
    modalTitle: { color: colors.text, fontSize: 20, fontWeight: "800" },
    modalSubtitle: { color: colors.textSecondary, fontSize: 12, marginTop: 4 },
    closeButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center" },
    closeButtonText: { color: colors.textSecondary, fontSize: 15, fontWeight: "700" },
    label: { fontSize: 13, color: colors.text, fontWeight: "600", marginBottom: 9, marginTop: 12 },
    categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    categoryButton: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 10 },
    categoryButtonActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
    categoryButtonDisabled: { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
    categoryText: { color: colors.textSecondary, fontSize: 12, fontWeight: "600" },
    categoryTextActive: { color: colors.primary },
    disabledText: { color: colors.textMuted },
    input: { backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 13, color: colors.text, fontSize: 15 },
    primaryButton: { backgroundColor: colors.primary, padding: 14, borderRadius: 12, alignItems: "center", marginTop: 20 },
    primaryButtonText: { color: colors.white, fontWeight: "700" },
    disabledButton: { opacity: 0.6 }
  });
