import { AppHeader } from "@/components/common/AppHeader";
import { SafeAreaView } from "react-native-safe-area-context";

import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import {
  financeRepository,
  type MonthlyReport
} from "@/features/finance/finance.repository";
import { formatCurrency } from "@/utils/currency";

const monthLabel = (month: string) => {
  const [year, value] = month.split("-").map(Number);
  return new Date(year, value - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });
};

export default function ReportsScreen() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReport(await financeRepository.getMonthlyReport(month));
    } catch (error) {
      Alert.alert("Report error", error instanceof Error ? error.message : "Could not load report.");
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { void load(); }, [load]);

  const changeMonth = (direction: number) => {
    const [year, value] = month.split("-").map(Number);
    const date = new Date(year, value - 1 + direction, 1);
    setMonth(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`);
  };

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
      <AppHeader title="Reports" subtitle="Understand where your money goes." showBack />
      <View style={styles.monthPicker}>
        <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.monthButton}>
           <ChevronLeft size={20} color="#64748B" />
        </TouchableOpacity>
        <Text style={styles.monthText}>{monthLabel(month)}</Text>
        <TouchableOpacity
          onPress={() => changeMonth(1)}
          style={styles.monthButton}
          disabled={month >= new Date().toISOString().slice(0, 7)}
        >
          <ChevronRight size={20} color="#64748B" />
        </TouchableOpacity>
      </View>
      {loading ? <Text style={styles.muted}>Loading report...</Text> : report && (
        <>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Net cash flow</Text>
            <Text style={[styles.net, { color: report.net >= 0 ? "#16A34A" : "#DC2626" }]}>
              {formatCurrency(report.net)}
            </Text>
            <Text style={styles.summaryNote}>Income minus expenses</Text>
          </View>
          <View style={styles.metrics}>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Income</Text>
              <Text style={styles.income}>{formatCurrency(report.income)}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Expenses</Text>
              <Text style={styles.expense}>{formatCurrency(report.expense)}</Text>
            </View>
          </View>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Spending by category</Text>
            {report.categories.length === 0 ? (
              <Text style={styles.muted}>No expenses recorded this month.</Text>
            ) : report.categories.map((item) => {
              const percent = report.expense > 0 ? item.amount / report.expense * 100 : 0;
              return (
                <View key={item.categoryId} style={styles.category}>
                  <View style={styles.categoryRow}>
                    <Text style={styles.categoryName}>{item.categoryId}</Text>
                    <Text style={styles.categoryAmount}>{formatCurrency(item.amount)}</Text>
                  </View>
                  <View style={styles.track}>
                    <View style={[styles.progress, { width: `${percent}%` }]} />
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}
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
  monthPicker: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  monthButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  arrow: { fontSize: 28, color: "#2563EB", lineHeight: 32 },
  monthText: { fontSize: 16, fontWeight: "700", color: "#111827" },
  summaryCard: { backgroundColor: "#111827", padding: 22, borderRadius: 20, marginBottom: 14 },
  summaryLabel: { color: "#D1D5DB", fontSize: 13 },
  net: { fontSize: 30, fontWeight: "800", marginTop: 8 },
  summaryNote: { color: "#9CA3AF", marginTop: 5 },
  metrics: { flexDirection: "row", gap: 12, marginBottom: 14 },
  metricCard: { flex: 1, backgroundColor: "#FFFFFF", padding: 16, borderRadius: 16 },
  metricLabel: { color: "#6B7280", fontSize: 13 },
  income: { color: "#16A34A", fontSize: 18, fontWeight: "800", marginTop: 8 },
  expense: { color: "#DC2626", fontSize: 18, fontWeight: "800", marginTop: 8 },
  card: { backgroundColor: "#FFFFFF", padding: 16, borderRadius: 18 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#111827", marginBottom: 16 },
  category: { marginBottom: 16 },
  categoryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  categoryName: { color: "#374151", textTransform: "capitalize" },
  categoryAmount: { color: "#111827", fontWeight: "700" },
  track: { height: 8, backgroundColor: "#E5E7EB", borderRadius: 8, overflow: "hidden" },
  progress: { height: 8, backgroundColor: "#2563EB", borderRadius: 8 },
  muted: { color: "#6B7280", marginTop: 8 }
});


