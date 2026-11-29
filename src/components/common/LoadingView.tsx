import { View, ActivityIndicator, StyleSheet } from "react-native";
import { AppText } from "./AppText";
import { useTheme } from "@/hooks/useTheme";

type LoadingViewProps = {
  message?: string;
};

export function LoadingView({
  message = "Loading..."
}: LoadingViewProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      <AppText color={colors.textSecondary}>{message}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12
  }
});