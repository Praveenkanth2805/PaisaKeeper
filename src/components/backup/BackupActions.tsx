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
  canBackup: boolean;
  hasBackup: boolean;
  isBusy: boolean;
  progress: { direction: "upload" | "download"; percentage: number } | null;
  onBackupNow: () => void;
  onRestore: () => void;
};

export function BackupActions({
  canBackup,
  hasBackup,
  isBusy,
  progress,
  onBackupNow,
  onRestore
}: Props) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  return (
    <View>
      {canBackup && (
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
      )}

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
        <View style={styles.progressContainer}>
          {progress ? (
            <>
              <View style={styles.progressHeading}>
                <Text style={styles.note}>
                  {progress.direction === "upload" ? "Uploading backup" : "Downloading backup"}
                </Text>
                <Text style={styles.percentage}>{progress.percentage}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[styles.progressFill, { width: `${progress.percentage}%` }]}
                />
              </View>
            </>
          ) : (
            <Text style={styles.note}>Preparing. Please wait and do not close PaisaKeeper.</Text>
          )}
        </View>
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
    },
    progressContainer: {
      marginTop: 10
    },
    progressHeading: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between"
    },
    percentage: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "700"
    },
    progressTrack: {
      height: 6,
      overflow: "hidden",
      borderRadius: 3,
      backgroundColor: colors.border,
      marginTop: 6
    },
    progressFill: {
      height: "100%",
      borderRadius: 3,
      backgroundColor: colors.primary
    }
  });
}
