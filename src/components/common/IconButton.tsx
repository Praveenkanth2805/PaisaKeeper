import { Pressable, StyleSheet, type ViewStyle } from "react-native";
import { AppText } from "./AppText";
import { useTheme } from "@/hooks/useTheme";
import { radius } from "@/theme";

type IconButtonProps = {
  icon: React.ReactNode;
  onPress: () => void;
  label: string;
  style?: ViewStyle;
};

export function IconButton({
  icon,
  onPress,
  label,
  style
}: IconButtonProps) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.surfaceSecondary,
          opacity: pressed ? 0.7 : 1
        },
        style
      ]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center"
  }
});