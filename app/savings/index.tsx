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

  const load = useCallback(async () => {
    try {
      setGoals(await financeRepository.getSavingsGoals());
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "Could not load goals.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const addGoal = async () => {
    try {
      const amount = Number(target);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Enter a valid target amount.");
      }
      await financeRepository.createSavingsGoal({
        name,
        targetAmount: rupeesToPaise(amount)
      });
      setName("");
      setTarget("");
      await load();
    } catch (error) {
      Alert.alert("Unable to create goal", error instanceof Error ? error.message : "Please try again.");
    }
  };

  const addContribution = async (goal: SavingsGoal) => {
    try {
      const amount = Number(contribution[goal.id]);
      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Enter a valid contribution amount.");
      }
      await financeRepository.addSavingsContribution(goal.id, rupeesToPaise(amount));
      setContribution((current) => ({ ...current, [goal.id]: "" }));
      await load();
    } catch (error) {
      Alert.alert("Contribution failed", error instanceof Error ? error.message : "Please try again.");
    }
  };

  const removeGoal = (id: string) => {
    Alert.alert("Delete savings goal?", "This will permanently delete this goal.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        await financeRepository.deleteSavingsGoal(id);
        await load();
      }}
    ]);
  };

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
      <ScreenBackButton />
  <Text style={styles.title}>Savings Goals</Text>
      <Text style={styles.subtitle}>Give every goal a plan.</Text>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Create a goal</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Goal name"
          style={styles.input}
        />
        <TextInput
          value={target}
          onChangeText={setTarget}
          placeholder="Target amount (â‚¹)"
          keyboardType="decimal-pad"
          style={[styles.input, styles.inputSpacing]}
        />
        <TouchableOpacity style={styles.primaryButton} onPress={() => void addGoal()}>
          <Text style={styles.primaryButtonText}>Create goal</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.sectionTitle}>Your goals</Text>
      {loading ? <Text style={styles.muted}>Loading...</Text> : goals.length === 0 ? (
        <Text style={styles.muted}>No savings goals yet.</Text>
      ) : goals.map((goal) => {
        const percent = Math.min(100, Math.round(goal.savedAmount / goal.targetAmount * 100));
        const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
        return (
          <View key={goal.id} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.goalName}>{goal.name}</Text>
              <TouchableOpacity onPress={() => removeGoal(goal.id)}>
                <Text style={styles.delete}>Delete</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.amount}>
              {formatCurrency(goal.savedAmount)} of {formatCurrency(goal.targetAmount)}
            </Text>
            <View style={styles.track}>
              <View style={[styles.progress, { width: `${percent}%` }]} />
            </View>
            <Text style={styles.muted}>
              {percent}% complete Â· {formatCurrency(remaining)} remaining
            </Text>
            {remaining > 0 && (
              <>
                <TextInput
                  value={contribution[goal.id] ?? ""}
                  onChangeText={(value) => setContribution((current) => ({
                    ...current,
                    [goal.id]: value
                  }))}
                  placeholder="Contribution amount (â‚¹)"
                  keyboardType="decimal-pad"
                  style={[styles.input, styles.inputSpacing]}
                />
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => void addContribution(goal)}
                >
                  <Text style={styles.secondaryButtonText}>Add contribution</Text>
                </TouchableOpacity>
              </>
            )}
            {percent === 100 && <Text style={styles.completed}>Goal completed!</Text>}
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
  input: { backgroundColor: "#F3F4F6", borderRadius: 12, padding: 13, color: "#111827" },
  inputSpacing: { marginTop: 10 },
  primaryButton: { backgroundColor: "#2563EB", padding: 14, borderRadius: 12, alignItems: "center", marginTop: 14 },
  primaryButtonText: { color: "#FFFFFF", fontWeight: "700" },
  secondaryButton: { backgroundColor: "#E8F0FF", padding: 12, borderRadius: 12, alignItems: "center", marginTop: 10 },
  secondaryButtonText: { color: "#1D4ED8", fontWeight: "700" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  goalName: { fontSize: 16, fontWeight: "700", color: "#111827", flex: 1 },
  amount: { color: "#374151", marginTop: 12, marginBottom: 10, fontWeight: "600" },
  track: { height: 9, borderRadius: 9, backgroundColor: "#E5E7EB", overflow: "hidden" },
  progress: { height: 9, borderRadius: 9, backgroundColor: "#16A34A" },
  muted: { color: "#6B7280", marginTop: 9 },
  delete: { color: "#DC2626", fontWeight: "600" },
  completed: { color: "#15803D", fontWeight: "700", marginTop: 12 }
});


