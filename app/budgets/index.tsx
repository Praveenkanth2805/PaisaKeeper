import { ScreenBackButton } from "@/components/common/ScreenBackButton";
import { SafeAreaView } from "react-native-safe-area-context";

import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { financeRepository, type Budget } from "@/features/finance/finance.repository";
import { formatCurrency, rupeesToPaise } from "@/utils/currency";
import { EXPENSE_CATEGORIES } from "@/constants/categories";

const currentMonth = new Date().toISOString().slice(0, 7);

export default function BudgetsScreen() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [spent, setSpent] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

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
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "Could not load budgets.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const addBudget = async () => {
    try {
      const value = Number(amount);
      if (!categoryId) throw new Error("Select a category.");
      if (!Number.isFinite(value) || value <= 0) throw new Error("Enter a valid amount.");
      await financeRepository.createBudget({
        categoryId,
        limitAmount: rupeesToPaise(value),
        month: currentMonth
      });
      setAmount("");
      setCategoryId("");
      await load();
    } catch (error) {
      Alert.alert("Unable to save", error instanceof Error ? error.message : "Please try again.");
    }
  };

  const removeBudget = (id: string) => {
    Alert.alert("Delete budget?", "This will remove this month's budget.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        await financeRepository.deleteBudget(id);
        await load();
      }}
    ]);
  };

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
      <ScreenBackButton />
  <Text style={styles.title}>Budgets</Text>
      <Text style={styles.subtitle}>Monthly spending limits Â· {currentMonth}</Text>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Create budget</Text>
        <Text style={styles.label}>Category ID</Text>
        <TextInput
          value={categoryId}
          onChangeText={setCategoryId}
          placeholder="e.g. food"
          autoCapitalize="none"
          style={styles.input}
        />
        <Text style={styles.label}>Monthly limit (â‚¹)</Text>
        <TextInput
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          placeholder="0.00"
          style={styles.input}
        />
        <TouchableOpacity style={styles.primaryButton} onPress={() => void addBudget()}>
          <Text style={styles.primaryButtonText}>Add budget</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.sectionTitle}>Your budgets</Text>
      {loading ? <Text style={styles.muted}>Loading...</Text> : budgets.length === 0 ? (
        <Text style={styles.muted}>No budgets yet. Create your first monthly budget.</Text>
      ) : budgets.map((budget) => {
        const value = spent[budget.categoryId] ?? 0;
        const ratio = value / budget.limitAmount;
        const percent = Math.round(ratio * 100);
        return (
          <View key={budget.id} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.itemTitle}>{budget.categoryId}</Text>
              <TouchableOpacity onPress={() => removeBudget(budget.id)}>
                <Text style={styles.delete}>Delete</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.amount}>
              {formatCurrency(value)} / {formatCurrency(budget.limitAmount)}
            </Text>
            <View style={styles.track}>
              <View style={[styles.progress, {
                width: `${Math.min(percent, 100)}%`,
                backgroundColor: ratio > 1 ? "#DC2626" : "#16A34A"
              }]} />
            </View>
            <Text style={styles.muted}>
              {percent}% used {ratio > 1 ? "Â· Budget exceeded" : ""}
            </Text>
          </View>
        );
      })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F7FB"
  },
  container: { padding: 20, paddingBottom: 40, backgroundColor: "#F5F7FB", flexGrow: 1 },
  title: { fontSize: 28, fontWeight: "800", color: "#111827" },
  subtitle: { color: "#6B7280", marginTop: 5, marginBottom: 20 },
  card: { backgroundColor: "#FFFFFF", padding: 16, borderRadius: 18, marginBottom: 14 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#111827", marginBottom: 12 },
  label: { fontSize: 13, color: "#6B7280", marginBottom: 6, marginTop: 10 },
  input: { backgroundColor: "#F3F4F6", borderRadius: 12, padding: 13, color: "#111827" },
  primaryButton: { backgroundColor: "#2563EB", padding: 14, borderRadius: 12, alignItems: "center", marginTop: 16 },
  primaryButtonText: { color: "#FFFFFF", fontWeight: "700" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  itemTitle: { fontSize: 16, fontWeight: "700", color: "#111827", textTransform: "capitalize" },
  amount: { color: "#374151", marginTop: 12, marginBottom: 10, fontWeight: "600" },
  track: { height: 9, borderRadius: 9, backgroundColor: "#E5E7EB", overflow: "hidden" },
  progress: { height: 9, borderRadius: 9 },
  muted: { color: "#6B7280", marginTop: 9 },
  delete: { color: "#DC2626", fontWeight: "600" }
});


