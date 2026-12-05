
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { LockKeyhole, Upload, Download, ShieldCheck } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import { useTheme } from "@/hooks/useTheme";
import { createEncryptedBackup } from "@/features/backup/backup.service";
import {
  readEncryptedBackup
} from "@/features/backup/backup-storage.service";
import {
  restoreEncryptedBackup
} from "@/features/backup/backup-restore.service";

export default function BackupScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [backupPassword, setBackupPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [restorePassword, setRestorePassword] = useState("");
  const [selectedFile, setSelectedFile] = useState<{
    uri: string;
    name: string;
  } | null>(null);
  const [loading, setLoading] = useState<"backup" | "restore" | null>(null);

  const handleCreateBackup = async () => {
    if (backupPassword.length < 12) {
      Alert.alert("Weak password", "Use at least 12 characters.");
      return;
    }

    if (backupPassword !== confirmPassword) {
      Alert.alert("Password mismatch", "Both passwords must match.");
      return;
    }

    setLoading("backup");

    try {
      const result = await createEncryptedBackup(backupPassword);

      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert(
          "Backup created",
          "The encrypted backup is saved inside PaisaKeeper, but sharing is unavailable on this device."
        );
        return;
      }

      await Sharing.shareAsync(result.uri, {
        mimeType: "application/octet-stream",
        dialogTitle: "Save PaisaKeeper backup"
      });

      setBackupPassword("");
      setConfirmPassword("");
    } catch (error) {
      Alert.alert(
        "Backup failed",
        error instanceof Error ? error.message : "Unable to create backup."
      );
    } finally {
      setLoading(null);
    }
  };

  const handleSelectFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
        multiple: false
      });

      if (result.canceled) return;

      const file = result.assets[0];

      if (!file.name.toLowerCase().endsWith(".json.enc")) {
        Alert.alert(
          "Invalid file",
          "Please select a PaisaKeeper .json.enc backup file."
        );
        return;
      }

      setSelectedFile({
        uri: file.uri,
        name: file.name
      });
      setRestorePassword("");
    } catch (error) {
      Alert.alert(
        "Unable to select file",
        error instanceof Error ? error.message : "Please try again."
      );
    }
  };

  const handleRestore = async () => {
    if (!selectedFile) {
      Alert.alert("Select backup", "Choose a backup file first.");
      return;
    }

    if (restorePassword.length < 12) {
      Alert.alert("Invalid password", "Enter your backup password.");
      return;
    }

    Alert.alert(
      "Restore backup?",
      "This will replace your current PaisaKeeper data. A safety backup will be created before restoring.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Restore",
          style: "destructive",
          onPress: () => {
            void performRestore();
          }
        }
      ]
    );
  };

  const performRestore = async () => {
    if (!selectedFile) return;

    setLoading("restore");

    try {
      const encryptedContent = await readEncryptedBackup(selectedFile.uri);
      const result = await restoreEncryptedBackup(
        encryptedContent,
        restorePassword
      );

      setRestorePassword("");
      setSelectedFile(null);

      Alert.alert(
        "Restore completed",
        `Your data has been restored successfully.\n\nA safety backup was created before restore.${result.notificationsRestored ? "" : "\n\nNotification schedules could not be refreshed. Please check your reminder settings."}`
      );
    } catch (error) {
      Alert.alert(
        "Restore failed",
        error instanceof Error ? error.message : "Unable to restore backup."
      );
    } finally {
      setLoading(null);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <AppHeader
          title="Backup & Restore"
          subtitle="Keep your financial data safe and recover it whenever needed."
          showBack
        />

        <View style={styles.infoCard}>
          <ShieldCheck size={25} color={colors.primary} />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Encrypted backup</Text>
            <Text style={styles.infoDescription}>
              Your backup is protected with AES-256-GCM encryption. Only your
              backup password can unlock it.
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeading}>
            <Download size={21} color={colors.primary} />
            <Text style={styles.sectionTitle}>Create backup</Text>
          </View>
          <Text style={styles.description}>
            Create an encrypted copy of your accounts, transactions, budgets,
            savings goals and app preferences.
          </Text>

          <Text style={styles.label}>Backup password</Text>
          <TextInput
            style={styles.input}
            value={backupPassword}
            onChangeText={setBackupPassword}
            placeholder="At least 12 characters"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            editable={loading === null}
          />

          <Text style={styles.label}>Confirm password</Text>
          <TextInput
            style={styles.input}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Enter password again"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            editable={loading === null}
          />

          <Text style={styles.hint}>
            Keep this password safe. It cannot be recovered if you forget it.
          </Text>

          <TouchableOpacity
            style={[styles.primaryButton, loading !== null && styles.disabledButton]}
            onPress={handleCreateBackup}
            disabled={loading !== null}
            accessibilityRole="button"
          >
            {loading === "backup" ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <LockKeyhole size={18} color={colors.white} />
                <Text style={styles.primaryButtonText}>Create & Share Backup</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeading}>
            <Upload size={21} color={colors.primary} />
            <Text style={styles.sectionTitle}>Restore backup</Text>
          </View>
          <Text style={styles.description}>
            Select a previously created PaisaKeeper backup file and enter its
            password to restore your data.
          </Text>

          <TouchableOpacity
            style={styles.selectButton}
            onPress={handleSelectFile}
            disabled={loading !== null}
            accessibilityRole="button"
          >
            <Upload size={18} color={colors.primary} />
            <Text style={styles.selectButtonText}>
              {selectedFile ? "Choose another file" : "Select backup file"}
            </Text>
          </TouchableOpacity>

          {selectedFile && (
            <View style={styles.fileInfo}>
              <Text style={styles.fileName} numberOfLines={2}>
                {selectedFile.name}
              </Text>
            </View>
          )}

          <Text style={styles.label}>Backup password</Text>
          <TextInput
            style={styles.input}
            value={restorePassword}
            onChangeText={setRestorePassword}
            placeholder="Enter backup password"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            editable={loading === null}
          />

          <Text style={styles.warning}>
            Restoring replaces your current financial data. A safety backup is
            created automatically before the restore.
          </Text>

          <TouchableOpacity
            style={[
              styles.restoreButton,
              (!selectedFile || loading !== null) && styles.disabledButton
            ]}
            onPress={handleRestore}
            disabled={!selectedFile || loading !== null}
            accessibilityRole="button"
          >
            {loading === "restore" ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryButtonText}>Restore Backup</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(colors: ReturnType<typeof useTheme>["colors"]) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background
    },
    container: {
      padding: 20,
      paddingBottom: 32
    },
    infoCard: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      padding: 16,
      borderRadius: 16,
      backgroundColor: colors.primarySoft,
      marginBottom: 16
    },
    infoContent: {
      flex: 1,
      gap: 5
    },
    infoTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "700"
    },
    infoDescription: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 18
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      marginBottom: 16
    },
    sectionHeading: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      marginBottom: 9
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "700"
    },
    description: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 19,
      marginBottom: 16
    },
    label: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "600",
      marginBottom: 7,
      marginTop: 12
    },
    input: {
      height: 48,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 13,
      color: colors.text,
      backgroundColor: colors.background,
      fontSize: 14
    },
    hint: {
      color: colors.textMuted,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 9
    },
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
    primaryButtonText: {
      color: colors.white,
      fontSize: 14,
      fontWeight: "700"
    },
    disabledButton: {
      opacity: 0.5
    },
    selectButton: {
      minHeight: 46,
      borderWidth: 1,
      borderColor: colors.primary,
      borderRadius: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 9
    },
    selectButtonText: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: "700"
    },
    fileInfo: {
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 10,
      padding: 11,
      marginTop: 10
    },
    fileName: {
      color: colors.text,
      fontSize: 12
    },
    warning: {
      color: colors.warning,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 12
    },
    restoreButton: {
      minHeight: 48,
      borderRadius: 12,
      backgroundColor: colors.expense,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 16
    }
  });
}
