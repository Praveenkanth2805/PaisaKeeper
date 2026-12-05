import { ShieldCheck } from "lucide-react-native";
import { Text, TouchableOpacity, View, StyleSheet } from "react-native";
import { useTheme } from "@/hooks/useTheme";

type Props = {
  disabled: boolean;
  onEnable: () => void;
  onRemindLater: () => void;
};

export function BackupReminderCard({
  disabled,
  onEnable,
  onRemindLater
}: Props) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <ShieldCheck size={21} color={colors.primary} />
        <Text style={styles.title}>Protect your financial data</Text>
      </View>

      <Text style={styles.description}>
        Automatic backup is turned off. Enable it to keep your PaisaKeeper
        data protected in Google Drive.
      </Text>

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={onEnable}
        disabled={disabled}
        accessibilityRole="button"
      >
        <Text style={styles.primaryButtonText}>Enable Backup</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={onRemindLater}
        disabled={disabled}
        accessibilityRole="button"
      >
        <Text style={styles.secondaryButtonText}>Remind me later</Text>
      </TouchableOpacity>
    </View>
  );
}

function createStyles(colors: ReturnType<typeof useTheme>["colors"]) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.primary,
      padding: 16,
      marginBottom: 16
    },
    heading: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      marginBottom: 9
    },
    title: {
      color: colors.text,
      fontSize: 15,
      fontWeight: "700"
    },
    description: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 19
    },
    primaryButton: {
      minHeight: 43,
      borderRadius: 10,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 14
    },
    primaryButtonText: {
      color: colors.white,
      fontSize: 13,
      fontWeight: "700"
    },
    secondaryButton: {
      alignItems: "center",
      paddingVertical: 11
    },
    secondaryButtonText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: "600"
    }
  });
}