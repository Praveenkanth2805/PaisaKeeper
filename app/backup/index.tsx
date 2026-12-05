
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Cloud, RotateCcw } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import {
  BackupActions,
  BackupReminderCard,
  BackupSettingsCard,
  GoogleAccountCard
} from "@/components/backup";
import { useTheme } from "@/hooks/useTheme";
import { backupSettingsService } from "@/features/backup/backup-settings.service";
import { googleAuthService } from "@/features/backup/google-auth.service";
import { googleDriveService } from "@/features/backup/google-drive.service";
import { createGoogleDriveBackup } from "@/features/backup/google-drive-backup.service";
import {
  restoreGoogleDriveBackup,
  restoreDriveRestoreSafetyBackup
} from "@/features/backup/backup-restore.service";
import type { DriveAppDataFile } from "@/features/backup/google-drive.service";

export default function BackupScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { weeklyReminder } = useLocalSearchParams<{ weeklyReminder?: string }>();

  const [backupEnabled, setBackupEnabled] = useState(true);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [backupFiles, setBackupFiles] = useState<DriveAppDataFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [showWeeklyReminder, setShowWeeklyReminder] = useState(false);
  const [hasSafetyBackup, setHasSafetyBackup] = useState(false);

  const refreshDriveFiles = useCallback(async (email: string | null) => {
    if (!email) {
      setBackupFiles([]);
      return;
    }

    const accessToken = await googleAuthService.getAccessToken();
    const files = await googleDriveService.listBackupFiles(accessToken);
    setBackupFiles(files);
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const settings = await backupSettingsService.get();

      setBackupEnabled(settings.backupEnabled);
      setAccountEmail(settings.googleAccountEmail);
      setLastBackupAt(settings.lastBackupAt);
      setHasSafetyBackup(
        Boolean(settings.driveRestoreSafetyBackupUri)
      );

      if (settings.googleAccountEmail) {
        await refreshDriveFiles(settings.googleAccountEmail);
      }
    } catch (error) {
      Alert.alert(
        "Backup",
        error instanceof Error ? error.message : "Unable to load backup details."
      );
    } finally {
      setIsLoading(false);
    }
  }, [refreshDriveFiles]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    if (weeklyReminder === "1" && !isLoading && !backupEnabled) {
      setShowWeeklyReminder(true);
    }
  }, [weeklyReminder, isLoading, backupEnabled]);

  const handleConnect = async () => {
    if (isBusy) return;

    setIsBusy(true);

    try {
      const connection = await googleAuthService.connect();

      setAccountEmail(connection.email);
      await refreshDriveFiles(connection.email);

      Alert.alert(
        "Google Account Connected",
        `Connected successfully with ${connection.email}.`
      );
    } catch (error) {
      Alert.alert(
        "Connection Failed",
        error instanceof Error ? error.message : "Unable to connect Google account."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleDisconnect = () => {
    Alert.alert(
      "Disconnect Google Account",
      "Google Drive access will be revoked. Your existing cloud backup will remain in your Google account.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Disconnect",
          style: "destructive",
          onPress: () => {
            void (async () => {
              setIsBusy(true);

              try {
                await googleAuthService.disconnect();
                setAccountEmail(null);
                setBackupFiles([]);
                Alert.alert("Disconnected", "Google account disconnected.");
              } catch (error) {
                Alert.alert(
                  "Disconnect Failed",
                  error instanceof Error ? error.message : "Unable to disconnect account."
                );
              } finally {
                setIsBusy(false);
              }
            })();
          }
        }
      ]
    );
  };

  const handleBackupToggle = async (enabled: boolean): Promise<boolean> => {
    const previousValue = backupEnabled;
    setBackupEnabled(enabled);

    try {
      await backupSettingsService.setBackupEnabled(enabled);
      return true;
    } catch {
      setBackupEnabled(previousValue);
      Alert.alert("Error", "Unable to save backup preference.");
      return false;
    }
  };

  const handleEnableFromReminder = async () => {
    const success = await handleBackupToggle(true);

    if (success) {
      setShowWeeklyReminder(false);
    }
  };

  const handleBackupNow = async () => {
    if (!accountEmail || isBusy) return;

    setIsBusy(true);

    try {
      const accessToken = await googleAuthService.getAccessToken();
      const result = await createGoogleDriveBackup(accessToken);

      setLastBackupAt(result.createdAt);
      await refreshDriveFiles(accountEmail);

      Alert.alert(
        "Backup Complete",
        "Your PaisaKeeper data was backed up to Google Drive."
      );
    } catch (error) {
      Alert.alert(
        "Backup Failed",
        error instanceof Error ? error.message : "Unable to create Google Drive backup."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const performRestore = async (file: DriveAppDataFile) => {
    if (!accountEmail || isBusy) return;

    setIsBusy(true);

    try {
      const accessToken = await googleAuthService.getAccessToken();
      const encryptionKey = await googleDriveService.getEncryptionKey(accessToken);

      if (!encryptionKey) {
        throw new Error("Google Drive encryption key was not found.");
      }

      const encryptedContent = await googleDriveService.downloadBackup(
        accessToken,
        file.id
      );

      const result = await restoreGoogleDriveBackup(
        encryptedContent,
        encryptionKey
      );

      setHasSafetyBackup(true);

      Alert.alert(
        "Restore Complete",
        `Your PaisaKeeper data has been restored.\n\nA local safety backup was created.\n\nNotifications: ${
          result.notificationsRestored ? "Restored" : "Could not refresh"
        }`
      );
    } catch (error) {
      const settings = await backupSettingsService.get().catch(() => null);
      setHasSafetyBackup(
        Boolean(settings?.driveRestoreSafetyBackupUri)
      );

      Alert.alert(
        "Restore Failed",
        error instanceof Error ? error.message : "Unable to restore Google Drive backup."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleRestore = () => {
    const latestBackup = backupFiles[0];

    if (!latestBackup) return;

    Alert.alert(
      "Restore from Google Drive",
      "This will replace your current PaisaKeeper data with the selected cloud backup. A local safety backup will be created first. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Restore",
          style: "destructive",
          onPress: () => void performRestore(latestBackup)
        }
      ]
    );
  };

  const performSafetyRecovery = async () => {
    if (isBusy) return;

    setIsBusy(true);

    try {
      const result = await restoreDriveRestoreSafetyBackup();

      Alert.alert(
        "Recovery Complete",
        `Your previous PaisaKeeper data has been recovered.\n\nNotifications: ${
          result.notificationsRestored ? "Restored" : "Could not refresh"
        }\n\nThe safety backup has been preserved.`
      );
    } catch (error) {
      Alert.alert(
        "Recovery Failed",
        error instanceof Error ? error.message : "Unable to recover previous data."
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleSafetyRecovery = () => {
    Alert.alert(
      "Recover Previous Data",
      "This will replace your current PaisaKeeper data with the data saved before the previous Google Drive restore. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Recover",
          style: "destructive",
          onPress: () => void performSafetyRecovery()
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <AppHeader
          title="Backup & Restore"
          subtitle="Keep your financial data safe and recover it whenever needed."
          showBack
        />

        {showWeeklyReminder && (
          <BackupReminderCard
            disabled={isBusy}
            onEnable={() => void handleEnableFromReminder()}
            onRemindLater={() => setShowWeeklyReminder(false)}
          />
        )}

        <View style={styles.card}>
          <View style={styles.sectionHeading}>
            <Cloud size={21} color={colors.primary} />
            <Text style={styles.sectionTitle}>Google Drive Backup</Text>
          </View>

          <Text style={styles.description}>
            Keep your PaisaKeeper data backed up securely in your Google Drive.
            Connect your Google account to get started.
          </Text>

          <GoogleAccountCard
            accountEmail={accountEmail}
            isLoading={isLoading}
            isBusy={isBusy}
            onConnect={() => void handleConnect()}
            onDisconnect={handleDisconnect}
          />

          <View style={styles.divider} />

          <BackupSettingsCard
            backupEnabled={backupEnabled}
            lastBackupAt={lastBackupAt}
            disabled={isBusy}
            onToggle={(enabled) => void handleBackupToggle(enabled)}
          />

          {accountEmail && (
            <BackupActions
              hasBackup={backupFiles.length > 0}
              isBusy={isBusy}
              onBackupNow={() => void handleBackupNow()}
              onRestore={handleRestore}
            />
          )}
        </View>

        {hasSafetyBackup && (
          <View style={styles.card}>
            <View style={styles.sectionHeading}>
              <RotateCcw size={21} color={colors.primary} />
              <Text style={styles.sectionTitle}>Safety Recovery</Text>
            </View>

            <Text style={styles.description}>
              A local copy of your data was saved before the previous Google Drive restore.
              You can use it to recover your earlier data.
            </Text>

            <View style={styles.recoveryButton}>
              <Text
                style={styles.recoveryButtonText}
                onPress={handleSafetyRecovery}
              >
                {isBusy ? "Please wait..." : "Recover Previous Data"}
              </Text>
            </View>
          </View>
        )}

        {isBusy && (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
          </View>
        )}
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
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 14
    },
    recoveryButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 13,
      alignItems: "center"
    },
    recoveryButtonText: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "700"
    },
    loading: {
      paddingVertical: 12,
      alignItems: "center"
    }
  });
}
