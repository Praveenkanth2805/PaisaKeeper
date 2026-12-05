import { RefreshCw } from "lucide-react-native";
import { StyleSheet, Switch, Text, View } from "react-native";
import { useTheme } from "@/hooks/useTheme";

type Props = {
  backupEnabled: boolean;
  lastBackupAt: string | null;
  disabled: boolean;
  onToggle: (enabled: boolean) => void;
};

export function BackupSettingsCard({
  backupEnabled,
  lastBackupAt,
  disabled,
  onToggle
}: Props) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const formatDate = (value: string | null) => {
    if (!value) return "Not backed up yet";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Unknown";

    return date.toLocaleString();
  };

  return (
    <>
      <View style={styles.toggleRow}>
        <View style={styles.details}>
          <Text style={styles.title}>Automatic Backup</Text>
          <Text style={styles.description}>
            Enable automatic cloud backup for your account.
          </Text>
        </View>

        <Switch
          value={backupEnabled}
          onValueChange={onToggle}
          disabled={disabled}
          trackColor={{
            false: colors.border,
            true: colors.primary
          }}
          thumbColor={colors.white}
          accessibilityLabel="Automatic Backup"
        />
      </View>

      {!backupEnabled && (
        <Text style={styles.note}>
          Automatic backup is turned off. You can still create a backup manually.
        </Text>
      )}

      <View style={styles.divider} />

      <View style={styles.lastBackupRow}>
        <View>
          <Text style={styles.title}>Last Backup</Text>
          <Text style={styles.description}>{formatDate(lastBackupAt)}</Text>
        </View>

        <RefreshCw size={19} color={colors.textMuted} />
      </View>
    </>
  );
}

function createStyles(colors: ReturnType<typeof useTheme>["colors"]) {
  return StyleSheet.create({
    toggleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12
    },
    details: {
      flex: 1,
      gap: 4
    },
    title: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "700"
    },
    description: {
      color: colors.textSecondary,
      fontSize: 11,
      lineHeight: 17
    },
    note: {
      color: colors.textMuted,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 8
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 14
    },
    lastBackupRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between"
    }
  });
}