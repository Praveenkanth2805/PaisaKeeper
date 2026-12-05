import { Cloud, RefreshCw } from "lucide-react-native";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { useTheme } from "@/hooks/useTheme";

type Props = {
  hasBackup: boolean;
  isBusy: boolean;
  onBackupNow: () => void;
  onRestore: () => void;
};

export function BackupActions({
  hasBackup,
  isBusy,
  onBackupNow,
  onRestore
}: Props) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  return (
    <View>
      <TouchableOpacity
        style={[styles.primaryButton, isBusy && styles.disabled]}
        onPress={onBackupNow}
        disabled={isBusy}
        accessibilityRole="button"
      >
        {isBusy ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Cloud size={18} color={colors.white} />
            <Text style={styles.primaryText}>Back Up Now</Text>
          </>
        )}
      </TouchableOpacity>

      {hasBackup && (
        <TouchableOpacity
          style={styles.restoreButton}
          onPress={onRestore}
          disabled={isBusy}
          accessibilityRole="button"
        >
          <RefreshCw size={18} color={colors.primary} />
          <Text style={styles.restoreText}>Restore from Google Drive</Text>
        </TouchableOpacity>
      )}

      {isBusy && (
        <Text style={styles.note}>
          Please wait. Do not close PaisaKeeper during this operation.
        </Text>
      )}
    </View>
  );
}

function createStyles(colors: ReturnType<typeof useTheme>["colors"]) {
  return StyleSheet.create({
    primaryButton: {
      minHeight: 48,
      borderRadius: 12,
      backgroundColor: colors.primary,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 9,
      marginTop: 17,
      paddingHorizontal: 12
    },
    primaryText: {
      color: colors.white,
      fontSize: 14,
      fontWeight: "700"
    },
    disabled: {
      opacity: 0.6
    },
    restoreButton: {
      minHeight: 46,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.primary,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 9,
      marginTop: 10,
      paddingHorizontal: 12
    },
    restoreText: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: "700"
    },
    note: {
      color: colors.textMuted,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 8
    }
  });
}