import {
  Pressable,
  ActivityIndicator,
  StyleSheet,
  type ViewStyle
} from "react-native";
import { AppText } from "./AppText";
import { useTheme } from "@/hooks/useTheme";
import { radius, spacing } from "@/theme";

type AppButtonProps = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "outline" | "danger";
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
};

export function AppButton({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  style
}: AppButtonProps) {
  const { colors } = useTheme();

  const backgroundColor = {
    primary: colors.primary,
    secondary: colors.primarySoft,
    outline: "transparent",
    danger: colors.expense
  }[variant];

  const textColor = {
    primary: "#FFFFFF",
    secondary: colors.primary,
    outline: colors.primary,
    danger: "#FFFFFF"
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor,
          borderColor: variant === "outline" ? colors.border : backgroundColor,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1
        },
        style
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <AppText color={textColor} variant="semibold" size={14} style={{ textAlign: "center" }}>
          {title}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center"
  }
});