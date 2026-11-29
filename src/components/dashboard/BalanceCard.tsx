import { View, StyleSheet, Pressable } from "react-native";
import { Eye, EyeOff, TrendingUp, Wallet } from "lucide-react-native";
import { useState } from "react";
import { AppText } from "@/components/common/AppText";
import { useTheme } from "@/hooks/useTheme";
import { radius, spacing } from "@/theme";
import { formatCurrency } from "@/utils/currency";

type BalanceCardProps = {
  balance: number;
  income: number;
  expense: number;
};

export function BalanceCard({ balance, income, expense }: BalanceCardProps) {
  const { colors } = useTheme();
  const [visible, setVisible] = useState(true);

  return (
    <View style={[styles.card, { backgroundColor: colors.primary }]}>
      <View style={styles.topRow}>
        <View style={styles.labelRow}>
          <Wallet color="#DCE5FF" size={18} />
          <AppText color="#DCE5FF" size={13} variant="medium">
            Total balance
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? "Hide balance" : "Show balance"}
          onPress={() => setVisible((value) => !value)}
          hitSlop={10}
        >
          {visible ? <Eye color="#FFFFFF" size={20} /> : <EyeOff color="#FFFFFF" size={20} />}
        </Pressable>
      </View>

      <AppText color="#FFFFFF" size={32} variant="bold" style={styles.balance}>
        {visible ? formatCurrency(balance) : "₹ ••••••"}
      </AppText>

      <View style={styles.divider} />

      <View style={styles.bottomRow}>
        <View style={styles.metric}>
          <View style={styles.metricLabel}>
            <View style={[styles.dot, { backgroundColor: "#6EE7B7" }]} />
            <AppText color="#DCE5FF" size={12}>Income</AppText>
          </View>
          <AppText color="#FFFFFF" size={15} variant="semibold">
            {visible ? formatCurrency(income, { compact: true }) : "••••"}
          </AppText>
        </View>
        <View style={styles.metric}>
          <View style={styles.metricLabel}>
            <View style={[styles.dot, { backgroundColor: "#FFB4B9" }]} />
            <AppText color="#DCE5FF" size={12}>Expense</AppText>
          </View>
          <AppText color="#FFFFFF" size={15} variant="semibold">
            {visible ? formatCurrency(expense, { compact: true }) : "••••"}
          </AppText>
        </View>
        <View style={styles.trend}>
          <TrendingUp color="#6EE7B7" size={17} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: 18
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  balance: {
    letterSpacing: -0.8
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.2)"
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  metric: {
    flex: 1,
    gap: 7
  },
  metricLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4
  },
  trend: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.13)",
    alignItems: "center",
    justifyContent: "center"
  }
});