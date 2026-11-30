
import { View, StyleSheet } from "react-native";
import { AppText } from "./AppText";
import { ScreenBackButton } from "./ScreenBackButton";
import { useTheme } from "@/hooks/useTheme";

type AppHeaderProps = {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  showBack?: boolean;
};

export function AppHeader({
  title,
  subtitle,
  right,
  showBack = false
}: AppHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      {showBack && <ScreenBackButton />}
      <View style={styles.content}>
        <AppText size={21} variant="bold">
          {title}
        </AppText>
        {subtitle ? (
          <AppText color={colors.textSecondary} size={12}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 22
  },
  content: {
    flex: 1,
    gap: 3
  }
});
