
import { Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { AppText } from "./AppText";
import { useTheme } from "@/hooks/useTheme";

export function ScreenBackButton() {
  const { colors } = useTheme();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      onPress={handleBack}
      style={[
        styles.button,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border
        }
      ]}
    >
      <ChevronLeft size={20} color={colors.text} />
      <AppText size={13} variant="semibold">Back</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: "flex-start",
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 18
  }
});
