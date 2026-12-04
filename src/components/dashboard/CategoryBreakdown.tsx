import { View, StyleSheet } from "react-native";
import { AppCard } from "@/components/common/AppCard";
import { AppText } from "@/components/common/AppText";
import { useTheme } from "@/hooks/useTheme";
import type { CategoryData } from "@/features/dashboard/dashboard.types";
import { formatCurrency } from "@/utils/currency";
import { radius, spacing } from "@/theme";

type Props = {
  categories: CategoryData[];
  monthLabel: string;
};

export function CategoryBreakdown({ categories, monthLabel }: Props) {
  const { colors } = useTheme();

  return (
    <AppCard>
      <View style={styles.header}>
        <AppText size={16} variant="semibold">Spending by category</AppText>
        <AppText size={11} color={colors.textSecondary}>{monthLabel}</AppText>
      </View>

      <View style={styles.list}>
        {categories.map((category) => (
          <View key={category.id} style={styles.item}>
            <View style={styles.details}>
              <View style={[styles.dot, { backgroundColor: category.color }]} />
              <AppText size={13} variant="medium" style={styles.name}>
                {category.name}
              </AppText>
              <AppText size={12} variant="semibold">
                {formatCurrency(category.amount, { compact: true })}
              </AppText>
            </View>
            <View style={[styles.track, { backgroundColor: colors.surfaceSecondary }]}>
              <View
                style={[
                  styles.progress,
                  {
                    width: `${Math.min(100, Math.max(0, category.percentage))}%`,
                    backgroundColor: category.color
                  }
                ]}
              />
            </View>
          </View>
        ))}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  list: {
    marginTop: spacing.lg,
    gap: 17
  },
  item: {
    gap: 9
  },
  details: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5
  },
  name: {
    flex: 1
  },
  track: {
    height: 7,
    borderRadius: radius.full,
    overflow: "hidden"
  },
  progress: {
    height: "100%",
    borderRadius: radius.full
  }
});