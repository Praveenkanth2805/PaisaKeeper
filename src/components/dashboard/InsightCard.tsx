import { View, StyleSheet } from "react-native";
import { CheckCircle2, Info, TriangleAlert } from "lucide-react-native";
import { AppCard } from "@/components/common/AppCard";
import { AppText } from "@/components/common/AppText";
import { useTheme } from "@/hooks/useTheme";
import type { DashboardInsight } from "@/features/dashboard/dashboard.types";

type Props = {
  insight: DashboardInsight;
};

export function InsightCard({ insight }: Props) {
  const { colors } = useTheme();

  const config = {
    success: {
      icon: CheckCircle2,
      color: colors.income,
      background: colors.incomeSoft
    },
    warning: {
      icon: TriangleAlert,
      color: colors.warning,
      background: colors.warningSoft
    },
    info: {
      icon: Info,
      color: colors.primary,
      background: colors.primarySoft
    }
  }[insight.type];

  const Icon = config.icon;

  return (
    <AppCard style={styles.card}>
      <View style={[styles.icon, { backgroundColor: config.background }]}>
        <Icon color={config.color} size={20} />
      </View>
      <View style={styles.content}>
        <AppText size={14} variant="semibold">{insight.title}</AppText>
        <AppText size={12} color={colors.textSecondary} style={styles.description}>
          {insight.description}
        </AppText>
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center"
  },
  content: {
    flex: 1,
    gap: 6
  },
  description: {
    lineHeight: 18
  }
});