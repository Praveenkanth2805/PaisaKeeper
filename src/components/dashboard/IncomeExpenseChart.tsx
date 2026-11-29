
import { View, StyleSheet } from "react-native";
import Svg, { G, Line, Rect, Text as SvgText } from "react-native-svg";
import { AppCard } from "@/components/common/AppCard";
import { AppText } from "@/components/common/AppText";
import { useTheme } from "@/hooks/useTheme";
import type { ChartData } from "@/features/dashboard/dashboard.types";
import { formatCurrency } from "@/utils/currency";

type Props = {
  data: ChartData[];
};

export function IncomeExpenseChart({ data }: Props) {
  const { colors } = useTheme();

  const chartWidth = 310;
  const chartHeight = 160;
  const topPadding = 12;
  const bottomPadding = 25;
  const graphHeight = chartHeight - topPadding - bottomPadding;
  const maxValue = Math.max(1, ...data.flatMap((item) => [item.income, item.expense]));
  const groupWidth = chartWidth / Math.max(data.length, 1);
  const barWidth = Math.min(13, groupWidth * 0.25);

  return (
    <AppCard>
      <View style={styles.header}>
        <View style={styles.titleGroup}>
          <AppText size={16} variant="semibold">Income vs Expense</AppText>
          <AppText color={colors.textSecondary} size={12}>Monthly overview</AppText>
        </View>
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.income }]} />
            <AppText size={11} color={colors.textSecondary}>Income</AppText>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.expense }]} />
            <AppText size={11} color={colors.textSecondary}>Expense</AppText>
          </View>
        </View>
      </View>

      <View style={styles.chart}>
        <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          {[0, 1, 2, 3].map((index) => {
            const y = topPadding + (graphHeight / 3) * index;
            return (
              <Line
                key={index}
                x1="0"
                y1={y}
                x2={chartWidth}
                y2={y}
                stroke={colors.border}
                strokeDasharray="4 5"
                strokeWidth="1"
              />
            );
          })}

          {data.map((item, index) => {
            const center = groupWidth * index + groupWidth / 2;
            const incomeHeight = (item.income / maxValue) * graphHeight;
            const expenseHeight = (item.expense / maxValue) * graphHeight;

            return (
              <G key={item.label}>
                <Rect
                  x={center - barWidth - 2}
                  y={topPadding + graphHeight - incomeHeight}
                  width={barWidth}
                  height={incomeHeight}
                  rx="4"
                  fill={colors.income}
                />
                <Rect
                  x={center + 2}
                  y={topPadding + graphHeight - expenseHeight}
                  width={barWidth}
                  height={expenseHeight}
                  rx="4"
                  fill={colors.expense}
                />
                <SvgText
                  x={center}
                  y={chartHeight - 5}
                  fill={colors.textSecondary}
                  fontSize="10"
                  textAnchor="middle"
                >
                  {item.label}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      </View>

      {data.length > 0 && (
        <View style={[styles.footer, { borderTopColor: colors.border }]}>
          <View>
            <AppText color={colors.textSecondary} size={11}>Latest income</AppText>
            <AppText variant="semibold" size={14} color={colors.income}>
              {formatCurrency(data[data.length - 1].income, { compact: true })}
            </AppText>
          </View>
          <View>
            <AppText color={colors.textSecondary} size={11}>Latest expense</AppText>
            <AppText variant="semibold" size={14} color={colors.expense}>
              {formatCurrency(data[data.length - 1].expense, { compact: true })}
            </AppText>
          </View>
        </View>
      )}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8
  },
  titleGroup: {
    gap: 5,
    flex: 1
  },
  legend: {
    gap: 9
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4
  },
  chart: {
    marginTop: 20
  },
  footer: {
    borderTopWidth: 1,
    paddingTop: 14,
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between"
  }
});
