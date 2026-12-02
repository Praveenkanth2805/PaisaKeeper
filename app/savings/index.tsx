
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

export default function SavingsScreen() {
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

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F5F7FB" },
  container: { padding: 20, paddingBottom: 40, backgroundColor: "#F5F7FB", flexGrow: 1 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  sectionHeading: { flex: 1 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#111827" },
  sectionSubtitle: { fontSize: 12, color: "#6B7280", marginTop: 4 },
  addButton: { backgroundColor: "#E7EEFF", paddingHorizontal: 15, paddingVertical: 9, borderRadius: 12 },
  addButtonText: { color: "#2456C5", fontSize: 13, fontWeight: "700" },
  loader: { marginTop: 30 },
  card: { backgroundColor: "#FFFFFF", padding: 16, borderRadius: 18, marginBottom: 14 },
  emptyCard: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 24, alignItems: "center" },
  emptyTitle: { color: "#111827", fontSize: 16, fontWeight: "700" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  goalName: { fontSize: 16, fontWeight: "700", color: "#111827", flex: 1 },
  amount: { color: "#374151", marginTop: 12, marginBottom: 10, fontWeight: "600" },
  track: { height: 9, borderRadius: 9, backgroundColor: "#E5E7EB", overflow: "hidden" },
  progress: { height: 9, borderRadius: 9, backgroundColor: "#16A34A" },
  muted: { color: "#6B7280", marginTop: 9, fontSize: 12 },
  delete: { color: "#DC2626", fontWeight: "600", fontSize: 13 },
  input: { backgroundColor: "#F3F4F6", borderRadius: 12, padding: 13, color: "#111827", fontSize: 14 },
  inputSpacing: { marginTop: 12 },
  secondaryButton: { backgroundColor: "#E8F0FF", padding: 12, borderRadius: 12, alignItems: "center", marginTop: 10 },
  secondaryButtonText: { color: "#1D4ED8", fontWeight: "700" },
  completed: { color: "#15803D", fontWeight: "700", marginTop: 12 },
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(15, 23, 42, 0.45)" },
  modalCard: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 },
  modalHandle: { width: 40, height: 4, borderRadius: 4, backgroundColor: "#D1D5DB", alignSelf: "center", marginBottom: 18 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { color: "#111827", fontSize: 20, fontWeight: "800" },
  modalSubtitle: { color: "#6B7280", fontSize: 12, marginTop: 4 },
  closeButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  closeButtonText: { color: "#64748B", fontSize: 15, fontWeight: "700" },
  label: { fontSize: 13, color: "#374151", fontWeight: "600", marginBottom: 8, marginTop: 12 },
  primaryButton: { backgroundColor: "#2563EB", padding: 14, borderRadius: 12, alignItems: "center", marginTop: 20 },
  primaryButtonText: { color: "#FFFFFF", fontWeight: "700" },
  disabledButton: { opacity: 0.6 }
});
