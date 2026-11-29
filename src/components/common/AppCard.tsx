import {
  View,
  StyleSheet,
  type ViewProps
} from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { radius, spacing } from "@/theme";

type AppCardProps = ViewProps & {
  children: React.ReactNode;
  padding?: number;
};

export function AppCard({
  children,
  padding = spacing.lg,
  style,
  ...props
}: AppCardProps) {
  const { colors } = useTheme();

  return (
    <View
      {...props}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          padding
        },
        style
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.xl
  }
});