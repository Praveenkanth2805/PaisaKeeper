
import { useEffect, useRef, useState } from "react";
import { View, ActivityIndicator, AppState, Platform } from "react-native";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as Updates from "expo-updates";
import * as Notifications from "expo-notifications";
import { AppText } from "@/components/common/AppText";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useTheme } from "@/hooks/useTheme";
import { useAccountStore } from "@/store/account.store";
import { useTransactionStore } from "@/store/transaction.store";
import { notificationInboxRepository } from "@/features/notifications/notification-inbox.repository";
import { refreshBillReminderSchedules } from "@/features/notifications/bill-reminder.utils";
import { backupSettingsService } from "@/features/backup/backup-settings.service";
import { automaticBackupService } from "@/features/backup/automatic-backup.service";

export default function RootLayout() {
  const { colors, isDark } = useTheme();
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [updateRestartError, setUpdateRestartError] = useState(false);

  const hasPromptedForUpdate = useRef(false);
  const hasStartedUpdateCheck = useRef(false);

  const {
    isUpdatePending,
    isChecking,
    isDownloading,
    lastCheckForUpdateTimeSinceRestart
  } = Updates.useUpdates();

  useEffect(() => {
    let mounted = true;

    async function initialize() {
      try {
        await Promise.all([
          useAccountStore.getState().hydrate(),
          useTransactionStore.getState().hydrate()
        ]);

        if (mounted) setIsReady(true);
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error ? err.message : "Unable to initialize app"
          );
        }
      }
    }

    initialize();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (
      !isReady ||
      Platform.OS === "web" ||
      !Updates.isEnabled ||
      isUpdatePending ||
      isChecking ||
      isDownloading ||
      lastCheckForUpdateTimeSinceRestart ||
      hasStartedUpdateCheck.current
    ) {
      return;
    }

    hasStartedUpdateCheck.current = true;

    async function checkForUpdates() {
      try {
        const check = await Updates.checkForUpdateAsync();

        if (!check.isAvailable) return;

        const result = await Updates.fetchUpdateAsync();

        if (result.isNew && !hasPromptedForUpdate.current) {
          hasPromptedForUpdate.current = true;
          setShowUpdateModal(true);
        }
      } catch {
        // Update checks should never interrupt normal app usage.
      }
    }

    void checkForUpdates();
  }, [
    isReady,
    isUpdatePending,
    isChecking,
    isDownloading,
    lastCheckForUpdateTimeSinceRestart
  ]);

  useEffect(() => {
    if (!isReady || !isUpdatePending || hasPromptedForUpdate.current) return;

    hasPromptedForUpdate.current = true;
    setShowUpdateModal(true);
  }, [isReady, isUpdatePending]);

  async function restartForUpdate() {
    setUpdateRestartError(false);

    try {
      await Updates.reloadAsync();
    } catch {
      setUpdateRestartError(true);
    }
  }

  useEffect(() => {
    if (!isReady || Platform.OS === "web") return;

    let refreshing = false;
    let checkingBackupReminder = false;

    async function refreshSchedules() {
      if (refreshing) return;

      refreshing = true;
      try {
        await refreshBillReminderSchedules();
      } catch {
        // A later foreground refresh can retry scheduling.
      } finally {
        refreshing = false;
      }
    }

    async function checkBackupReminder() {
      if (checkingBackupReminder) return;

      checkingBackupReminder = true;

      try {
        const shouldShow =
          await backupSettingsService.shouldShowWeeklyReminder();

        if (shouldShow) {
          await backupSettingsService.recordWeeklyReminderShown();

          router.push({
            pathname: "/backup",
            params: { weeklyReminder: "1" }
          });
        }
      } catch {
        // A later foreground check can retry the reminder.
      } finally {
        checkingBackupReminder = false;
      }
    }

    function checkAutomaticBackup() {
      void automaticBackupService.run();
    }

    const receivedSubscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        const notificationId = notification.request.identifier;
        void notificationInboxRepository.markDeliveredByNotificationId(notificationId);
        void refreshSchedules();
      }
    );

    const responseSubscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const notificationId = response.notification.request.identifier;
        void notificationInboxRepository.markDeliveredByNotificationId(notificationId);

        const data = response.notification.request.content.data;
        if (data?.type === "bill") router.push("/reminders");
        if (data?.type === "budget") router.push("/budgets");
      }
    );

    const appStateSubscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void refreshSchedules();
        void checkBackupReminder();
        checkAutomaticBackup();
      }
    });

    void refreshSchedules();
    void checkBackupReminder();
    checkAutomaticBackup();

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
      appStateSubscription.remove();
    };
  }, [isReady]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={isDark ? "light" : "dark"} />

        {!isReady ? (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: colors.background,
              gap: 12
            }}
          >
            {error ? (
              <AppText color={colors.expense}>{error}</AppText>
            ) : (
              <>
                <ActivityIndicator color={colors.primary} size="large" />
                <AppText color={colors.textSecondary}>
                  Preparing PaisaKeeper...
                </AppText>
              </>
            )}
          </View>
        ) : (
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
              animation: "slide_from_right"
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="transactions/add"
              options={{ presentation: "modal" }}
            />
            <Stack.Screen name="transactions/[id]" />
            <Stack.Screen name="accounts/index" />
            <Stack.Screen name="budgets/index" />
            <Stack.Screen name="savings/index" />
            <Stack.Screen name="reports/index" />
            <Stack.Screen name="analytics/index" />
            <Stack.Screen name="settings/index" />
            <Stack.Screen name="reminders/index" />
            <Stack.Screen name="notifications/index" />
            <Stack.Screen name="help/index" />
            <Stack.Screen name="about/index" />
            <Stack.Screen name="categories/index" />
            <Stack.Screen name="backup/index" />
          </Stack>
        )}

        <ConfirmModal
          visible={isReady && showUpdateModal}
          title="Update ready"
          message={
            updateRestartError
              ? "Unable to restart PaisaKeeper. Please try again."
              : "A new version of PaisaKeeper has been downloaded. Restart the app to apply the latest improvements."
          }
          confirmText="Restart now"
          cancelText="Later"
          confirmButtonVariant="primary"
          variant="success"
          icon="success"
          onConfirm={restartForUpdate}
          onCancel={() => {
            setShowUpdateModal(false);
            setUpdateRestartError(false);
          }}
        />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
