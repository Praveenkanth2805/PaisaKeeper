import { View, StyleSheet } from "react-native";
import { AppText } from "./AppText";
import { useTheme } from "@/hooks/useTheme";

type AppHeaderProps = {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
};

export function AppHeader({ title, subtitle, right }: AppHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <AppText size={24} variant="bold">
          {title}
        </AppText>
        {subtitle ? (
          <AppText color={colors.textSecondary} size={13}>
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
    justifyContent: "space-between",
    gap: 12
  },
  content: {
    flex: 1,
    gap: 5
  }
});