
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  BriefcaseBusiness,
  Car,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  CircleEllipsis,
  Clapperboard,
  Gift,
  GraduationCap,
  HeartPulse,
  Receipt,
  ShoppingBag,
  Store,
  Utensils
} from "lucide-react-native";
import { AppHeader } from "@/components/common/AppHeader";
import { useTheme } from "@/hooks/useTheme";
import { useCategoryStore } from "@/store/category.store";
import {
  financeRepository,
  type MonthlyReport
} from "@/features/finance/finance.repository";
import { formatCurrency } from "@/utils/currency";

const categoryIcons = {
  utensils: Utensils,
  car: Car,
  "shopping-bag": ShoppingBag,
  receipt: Receipt,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  clapperboard: Clapperboard,
  "circle-ellipsis": CircleEllipsis,
  "briefcase-business": BriefcaseBusiness,
  store: Store,
  "chart-no-axes-combined": ChartNoAxesCombined,
  gift: Gift
};

function getCurrentMonth() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

const monthLabel = (month: string) => {
  const [year, value] = month.split("-").map(Number);

  return new Date(year, value - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });
};

export default function ReportsScreen() {
  const { colors } = useTheme();

  const categories = useCategoryStore((state) => state.categories);
  const hydrateCategories = useCategoryStore((state) => state.hydrate);

  const [month, setMonth] = useState(getCurrentMonth);
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);

  const currentMonth = getCurrentMonth();

  const load = useCallback(async () => {
    setLoading(true);

    try {
      setReport(await financeRepository.getMonthlyReport(month));
    } catch (error) {
      Alert.alert(
        "Report error",
        error instanceof Error ? error.message : "Could not load report."
      );
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    void hydrateCategories().catch(() => {});
  }, [hydrateCategories]);

  useEffect(() => {
    void load();
  }, [load]);

  const categoryMap = useMemo(
    () => new Map(
      categories
        .filter((category) => category.type === "expense")
        .map((category) => [category.id, category])
    ),
    [categories]
  );

  const changeMonth = (direction: number) => {
    const [year, value] = month.split("-").map(Number);
    const date = new Date(year, value - 1 + direction, 1);

    setMonth(
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
    );
  };

  const styles = createStyles(colors);

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <AppHeader
          title="Reports"
          subtitle="Understand where your money goes."
          showBack
        />

        <View style={styles.monthPicker}>
          <TouchableOpacity
            onPress={() => changeMonth(-1)}
            style={styles.monthButton}
            accessibilityRole="button"
            accessibilityLabel="Previous month"
          >
            <ChevronLeft size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <Text style={styles.monthText}>{monthLabel(month)}</Text>

          <TouchableOpacity
            onPress={() => changeMonth(1)}
            style={[
              styles.monthButton,
              month >= currentMonth && styles.disabledButton
            ]}
            disabled={month >= currentMonth}
            accessibilityRole="button"
            accessibilityLabel="Next month"
          >
            <ChevronRight size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <Text style={styles.muted}>Loading report...</Text>
        ) : report ? (
          <>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Net cash flow</Text>
              <Text
                style={[
                  styles.net,
                  {
                    color: report.net >= 0
                      ? colors.income
                      : colors.expense
                  }
                ]}
              >
                {formatCurrency(report.net)}
              </Text>
              <Text style={styles.summaryNote}>
                Income minus expenses
              </Text>
            </View>

            <View style={styles.metrics}>
              <View style={styles.metricCard}>
                <Text style={styles.metricLabel}>Income</Text>
                <Text style={styles.income}>
                  {formatCurrency(report.income)}
                </Text>
              </View>

              <View style={styles.metricCard}>
                <Text style={styles.metricLabel}>Expenses</Text>
                <Text style={styles.expense}>
                  {formatCurrency(report.expense)}
                </Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                Spending by category
              </Text>

              {report.categories.length === 0 ? (
                <Text style={styles.muted}>
                  No expenses recorded this month.
                </Text>
              ) : (
                report.categories.map((item) => {
                  const category = categoryMap.get(item.categoryId);
                  const name = category?.name ?? "Deleted category";
                  const color = category?.color ?? colors.textSecondary;
                  const Icon =
                    categoryIcons[
                      category?.icon as keyof typeof categoryIcons
                    ] ?? CircleEllipsis;

                  const percent = report.expense > 0
                    ? (item.amount / report.expense) * 100
                    : 0;

                  return (
                    <View key={item.categoryId} style={styles.category}>
                      <View style={styles.categoryRow}>
                        <View style={styles.categoryDetails}>
                          <View
                            style={[
                              styles.categoryIcon,
                              { backgroundColor: `${color}20` }
                            ]}
                          >
                            <Icon size={17} color={color} />
                          </View>
                          <Text style={styles.categoryName}>
                            {name}
                          </Text>
                        </View>

                        <Text style={styles.categoryAmount}>
                          {formatCurrency(item.amount)}
                        </Text>
                      </View>

                      <View style={styles.track}>
                        <View
                          style={[
                            styles.progress,
                            {
                              width: `${Math.min(100, Math.max(0, percent))}%`,
                              backgroundColor: color
                            }
                          ]}
                        />
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </>
        ) : (
          <Text style={styles.muted}>
            No report data available.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(colors: ReturnType<typeof useTheme>["colors"]) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background
    },
    container: {
      padding: 20,
      paddingBottom: 40,
      flexGrow: 1
    },
    monthPicker: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 18
    },
    monthButton: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center"
    },
    disabledButton: {
      opacity: 0.4
    },
    monthText: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.text
    },
    summaryCard: {
      backgroundColor: colors.surface,
      padding: 22,
      borderRadius: 20,
      marginBottom: 14
    },
    summaryLabel: {
      color: colors.textSecondary,
      fontSize: 13
    },
    net: {
      fontSize: 30,
      fontWeight: "800",
      marginTop: 8
    },
    summaryNote: {
      color: colors.textSecondary,
      marginTop: 5
    },
    metrics: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 14
    },
    metricCard: {
      flex: 1,
      backgroundColor: colors.surface,
      padding: 16,
      borderRadius: 16
    },
    metricLabel: {
      color: colors.textSecondary,
      fontSize: 13
    },
    income: {
      color: colors.income,
      fontSize: 18,
      fontWeight: "800",
      marginTop: 8
    },
    expense: {
      color: colors.expense,
      fontSize: 18,
      fontWeight: "800",
      marginTop: 8
    },
    card: {
      backgroundColor: colors.surface,
      padding: 16,
      borderRadius: 18
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 16
    },
    category: {
      marginBottom: 18
    },
    categoryRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 8,
      gap: 10
    },
    categoryDetails: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      flex: 1
    },
    categoryIcon: {
      width: 30,
      height: 30,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center"
    },
    categoryName: {
      color: colors.text,
      fontSize: 13,
      flexShrink: 1
    },
    categoryAmount: {
      color: colors.text,
      fontWeight: "700",
      fontSize: 13
    },
    track: {
      height: 8,
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 8,
      overflow: "hidden"
    },
    progress: {
      height: 8,
      borderRadius: 8
    },
    muted: {
      color: colors.textSecondary,
      marginTop: 8
    }
  });
}
