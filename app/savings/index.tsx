
import { AppHeader } from "@/components/common/AppHeader";
import { X } from "lucide-react-native";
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
import {
  financeRepository,
  type SavingsGoal
} from "@/features/finance/finance.repository";
import { formatCurrency, rupeesToPaise } from "@/utils/currency";
import { useTheme } from "@/hooks/useTheme";
import type { useThemeStore } from "@/store/theme.store";

export default function SavingsScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [contribution, setContribution] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [formVisible, setFormVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setGoals(await financeRepository.getSavingsGoals());
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "Could not load goals.");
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
    setName("");
    setTarget("");
  };

  const addGoal = async () => {
    const amount = Number(target);
    if (!name.trim()) {
      Alert.alert("Missing name", "Enter a name for your savings goal.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert("Invalid amount", "Enter a valid target amount.");
      return;
    }

    const amountInPaise = rupeesToPaise(amount);
    if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
      Alert.alert("Invalid amount", "The target amount is too large.");
      return;
    }

    setSaving(true);
    try {
      await financeRepository.createSavingsGoal({
        name: name.trim(),
        targetAmount: amountInPaise
      });
      setFormVisible(false);
      setName("");
      setTarget("");
      await load();
    } catch (error) {
      Alert.alert(
        "Unable to create goal",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const addContribution = async (goal: SavingsGoal) => {
    try {
      const amount = Number(contribution[goal.id]);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Enter a valid contribution amount.");
      }
      const amountInPaise = rupeesToPaise(amount);
      if (!Number.isSafeInteger(amountInPaise) || amountInPaise <= 0) {
        throw new Error("The contribution amount is too large.");
      }
      await financeRepository.addSavingsContribution(goal.id, amountInPaise);
      setContribution((current) => ({ ...current, [goal.id]: "" }));
      await load();
    } catch (error) {
      Alert.alert("Contribution failed", error instanceof Error ? error.message : "Please try again.");
    }
  };

  const removeGoal = (id: string) => {
    Alert.alert("Delete savings goal?", "This will permanently delete this goal.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await financeRepository.deleteSavingsGoal(id);
            await load();
          } catch (error) {
            Alert.alert("Unable to delete", error instanceof Error ? error.message : "Please try again.");
          }
        }
      }
    ]);
  };

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <AppHeader title="Savings Goals" subtitle="Give every goal a plan." showBack />

        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Your goals</Text>
            <Text style={styles.sectionSubtitle}>Keep moving towards what matters</Text>
          </View>
          <Pressable style={styles.addButton} onPress={() => setFormVisible(true)}>
            <Text style={styles.addButtonText}>+ Add</Text>
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#2563EB" style={styles.loader} />
        ) : goals.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No savings goals yet</Text>
            <Text style={styles.muted}>Create your first goal and start saving towards it.</Text>
          </View>
        ) : (
          goals.map((goal) => {
            const percent = Math.min(100, Math.round(goal.savedAmount / goal.targetAmount * 100));
            const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
            return (
              <View key={goal.id} style={styles.card}>
                <View style={styles.row}>
                  <Text style={styles.goalName}>{goal.name}</Text>
                  <Pressable onPress={() => removeGoal(goal.id)} hitSlop={8}>
                    <Text style={styles.delete}>Delete</Text>
                  </Pressable>
                </View>
                <Text style={styles.amount}>
                  {formatCurrency(goal.savedAmount)} of {formatCurrency(goal.targetAmount)}
                </Text>
                <View style={styles.track}>
                  <View style={[styles.progress, { width: `${percent}%` }]} />
                </View>
                <Text style={styles.muted}>
                  {percent}% complete · {formatCurrency(remaining)} remaining
                </Text>
                {remaining > 0 && (
                  <>
                    <TextInput
                      value={contribution[goal.id] ?? ""}
                      onChangeText={(value) => setContribution((current) => ({
                        ...current,
                        [goal.id]: value
                      }))}
                      placeholder="Contribution amount (₹)"
                      placeholderTextColor="#94A3B8"
                      keyboardType="decimal-pad"
                      style={[styles.input, styles.inputSpacing]}
                    />
                    <Pressable
                      style={styles.secondaryButton}
                      onPress={() => void addContribution(goal)}
                    >
                      <Text style={styles.secondaryButtonText}>Add contribution</Text>
                    </Pressable>
                  </>
                )}
                {percent === 100 && <Text style={styles.completed}>Goal completed!</Text>}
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
                <Text style={styles.modalTitle}>Create a goal</Text>
                <Text style={styles.modalSubtitle}>Give your savings a purpose</Text>
              </View>
              <Pressable style={styles.closeButton} onPress={closeForm} disabled={saving} hitSlop={8}>
                <X size={18} color="#64748B" />
              </Pressable>
            </View>

            <Text style={styles.label}>Goal name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. New laptop"
              placeholderTextColor="#94A3B8"
              style={styles.input}
              maxLength={50}
              editable={!saving}
            />

            <Text style={styles.label}>Target amount (₹)</Text>
            <TextInput
              value={target}
              onChangeText={setTarget}
              placeholder="0.00"
              placeholderTextColor="#94A3B8"
              keyboardType="decimal-pad"
              style={styles.input}
              maxLength={12}
              editable={!saving}
            />

            <Pressable
              style={[styles.primaryButton, saving && styles.disabledButton]}
              onPress={() => void addGoal()}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>Create goal</Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    emptyCard: { backgroundColor: colors.surface, borderRadius: 18, padding: 24, alignItems: "center" },
    emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
    row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    goalName: { fontSize: 16, fontWeight: "700", color: colors.text, flex: 1 },
    amount: { color: colors.text, marginTop: 12, marginBottom: 10, fontWeight: "600" },
    track: { height: 9, borderRadius: 9, backgroundColor: colors.surfaceSecondary, overflow: "hidden" },
    progress: { height: 9, borderRadius: 9, backgroundColor: colors.income },
    muted: { color: colors.textSecondary, marginTop: 9, fontSize: 12 },
    delete: { color: colors.expense, fontWeight: "600", fontSize: 13 },
    input: { backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 13, color: colors.text, fontSize: 14 },
    inputSpacing: { marginTop: 12 },
    secondaryButton: { backgroundColor: colors.primarySoft, padding: 12, borderRadius: 12, alignItems: "center", marginTop: 10 },
    secondaryButtonText: { color: colors.primary, fontWeight: "700" },
    completed: { color: colors.income, fontWeight: "700", marginTop: 12 },
    modalOverlay: { flex: 1, justifyContent: "flex-end" },
    modalBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
    modalCard: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 },
    modalHandle: { width: 40, height: 4, borderRadius: 4, backgroundColor: colors.border, alignSelf: "center", marginBottom: 18 },
    modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
    modalTitle: { color: colors.text, fontSize: 20, fontWeight: "800" },
    modalSubtitle: { color: colors.textSecondary, fontSize: 12, marginTop: 4 },
    closeButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center" },
    closeButtonText: { color: colors.textSecondary, fontSize: 15, fontWeight: "700" },
    label: { fontSize: 13, color: colors.text, fontWeight: "600", marginBottom: 8, marginTop: 12 },
    primaryButton: { backgroundColor: colors.primary, padding: 14, borderRadius: 12, alignItems: "center", marginTop: 20 },
    primaryButtonText: { color: colors.white, fontWeight: "700" },
    disabledButton: { opacity: 0.6 }
  });
