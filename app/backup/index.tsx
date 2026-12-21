import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Cloud, RotateCcw } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import { ConfirmModal } from "@/components/common/ConfirmModal";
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
import { hasUserBackupData } from "@/features/backup/backup.repository";
import {
  restoreGoogleDriveBackup,
  restoreDriveRestoreSafetyBackup
} from "@/features/backup/backup-restore.service";
import type { DriveAppDataFile } from "@/features/backup/google-drive.service";

type DialogVariant = "danger" | "warning" | "success" | "error";
type DialogIcon = "trash" | "warning" | "success" | "error";

type BackupDialog = {
  title: string;
  message: string;
  confirmText: string;
  cancelText?: string;
  showCancel: boolean;
  confirmButtonVariant: "primary" | "secondary" | "outline" | "danger";
  variant: DialogVariant;
  icon: DialogIcon;
  onConfirm?: () => void | Promise<void>;
};

export default function BackupScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { weeklyReminder } = useLocalSearchParams<{ weeklyReminder?: string }>();

  const [backupEnabled, setBackupEnabled] = useState(true);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [backupFiles, setBackupFiles] = useState<DriveAppDataFile[]>([]);
  const [canBackup, setCanBackup] = useState(false);
  const [transferProgress, setTransferProgress] = useState<{
    direction: "upload" | "download";
    percentage: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [showWeeklyReminder, setShowWeeklyReminder] = useState(false);
  const [hasSafetyBackup, setHasSafetyBackup] = useState(false);
  const [dialog, setDialog] = useState<BackupDialog | null>(null);

  const showDialog = (config: BackupDialog) => {
    setDialog(config);
  };

  const showNotice = (
    title: string,
    message: string,
    type: "success" | "error" | "warning" = "success"
  ) => {
    showDialog({
      title,
      message,
      confirmText: "OK",
      showCancel: false,
      confirmButtonVariant: "primary",
      variant: type,
      icon: type
    });
  };

  const handleDialogConfirm = async () => {
    const action = dialog?.onConfirm;
    setDialog(null);

    if (action) {
      await action();
    }
  };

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
      setCanBackup(await hasUserBackupData());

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
      showNotice(
        "Backup",
        error instanceof Error ? error.message : "Unable to load backup details.",
        "error"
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

      showNotice(
        "Google Account Connected",
        `Connected successfully with ${connection.email}.`
      );
    } catch (error) {
      showNotice(
        "Connection Failed",
        error instanceof Error ? error.message : "Unable to connect Google account.",
        "error"
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleDisconnect = () => {
    showDialog({
      title: "Disconnect Google Account",
      message:
        "Google Drive access will be revoked. Your existing cloud backup will remain in your Google account.",
      confirmText: "Disconnect",
      cancelText: "Cancel",
      showCancel: true,
      confirmButtonVariant: "danger",
      variant: "danger",
      icon: "warning",
      onConfirm: async () => {
        setIsBusy(true);

        try {
          await googleAuthService.disconnect();
          setAccountEmail(null);
          setBackupFiles([]);

          showNotice(
            "Disconnected",
            "Google account disconnected successfully."
          );
        } catch (error) {
          showNotice(
            "Disconnect Failed",
            error instanceof Error ? error.message : "Unable to disconnect account.",
            "error"
          );
        } finally {
          setIsBusy(false);
        }
      }
    });
  };

  const handleBackupToggle = async (enabled: boolean): Promise<boolean> => {
    const previousValue = backupEnabled;
    setBackupEnabled(enabled);

    try {
      await backupSettingsService.setBackupEnabled(enabled);
      return true;
    } catch {
      setBackupEnabled(previousValue);

      showNotice(
        "Unable to Update",
        "Unable to save backup preference.",
        "error"
      );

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
    setTransferProgress({ direction: "upload", percentage: 0 });

    try {
      const accessToken = await googleAuthService.getAccessToken();
      const result = await createGoogleDriveBackup(accessToken, (percentage) => {
        setTransferProgress({ direction: "upload", percentage });
      });

      setLastBackupAt(result.createdAt);
      await refreshDriveFiles(accountEmail);

      showNotice(
        "Backup Complete",
        "Your PaisaKeeper data was backed up to Google Drive."
      );
    } catch (error) {
      showNotice(
        "Backup Failed",
        error instanceof Error ? error.message : "Unable to create Google Drive backup.",
        "error"
      );
    } finally {
      setTransferProgress(null);
      setIsBusy(false);
    }
  };

  const performRestore = async (file: DriveAppDataFile) => {
    if (!accountEmail || isBusy) return;

    setIsBusy(true);
    setTransferProgress({ direction: "download", percentage: 0 });

    try {
      const accessToken = await googleAuthService.getAccessToken();
      const encryptionKey = await googleDriveService.getEncryptionKey(accessToken);

      if (!encryptionKey) {
        throw new Error("Google Drive encryption key was not found.");
      }

      const encryptedContent = await googleDriveService.downloadBackup(
        accessToken,
        file.id,
        (percentage) => setTransferProgress({ direction: "download", percentage })
      );

      const result = await restoreGoogleDriveBackup(
        encryptedContent,
        encryptionKey
      );

      setHasSafetyBackup(true);

      showNotice(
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

      showNotice(
        "Restore Failed",
        error instanceof Error ? error.message : "Unable to restore Google Drive backup.",
        "error"
      );
    } finally {
      setTransferProgress(null);
      setIsBusy(false);
    }
  };

  const handleRestore = () => {
    const latestBackup = backupFiles[0];

    if (!latestBackup) return;

    showDialog({
      title: "Restore from Google Drive",
      message:
        "This will replace your current PaisaKeeper data with the selected cloud backup. A local safety backup will be created first. Continue?",
      confirmText: "Restore",
      cancelText: "Cancel",
      showCancel: true,
      confirmButtonVariant: "danger",
      variant: "warning",
      icon: "warning",
      onConfirm: () => performRestore(latestBackup)
    });
  };

  const performSafetyRecovery = async () => {
    if (isBusy) return;

    setIsBusy(true);

    try {
      const result = await restoreDriveRestoreSafetyBackup();

      showNotice(
        "Recovery Complete",
        `Your previous PaisaKeeper data has been recovered.\n\nNotifications: ${
          result.notificationsRestored ? "Restored" : "Could not refresh"
        }\n\nThe safety backup has been preserved.`
      );
    } catch (error) {
      showNotice(
        "Recovery Failed",
        error instanceof Error ? error.message : "Unable to recover previous data.",
        "error"
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleSafetyRecovery = () => {
    showDialog({
      title: "Recover Previous Data",
      message:
        "This will replace your current PaisaKeeper data with the data saved before the previous Google Drive restore. Continue?",
      confirmText: "Recover",
      cancelText: "Cancel",
      showCancel: true,
      confirmButtonVariant: "danger",
      variant: "warning",
      icon: "warning",
      onConfirm: performSafetyRecovery
    });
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
              canBackup={canBackup}
              hasBackup={backupFiles.length > 0}
              isBusy={isBusy}
              progress={transferProgress}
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

      <ConfirmModal
        visible={Boolean(dialog)}
        title={dialog?.title ?? ""}
        message={dialog?.message ?? ""}
        confirmText={dialog?.confirmText ?? "OK"}
        cancelText={dialog?.cancelText ?? "Cancel"}
        showCancel={dialog?.showCancel ?? false}
        confirmButtonVariant={dialog?.confirmButtonVariant ?? "primary"}
        variant={dialog?.variant ?? "success"}
        icon={dialog?.icon ?? "success"}
        onConfirm={handleDialogConfirm}
        onCancel={() => setDialog(null)}
      />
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
