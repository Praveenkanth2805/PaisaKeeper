
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Linking,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useTheme } from "@/hooks/useTheme";
import { type ThemeMode } from "@/store/theme.store";
import { lightColors } from "@/theme/colors";
import {
  notificationPreferencesRepository,
  type NotificationPreferences
} from "@/features/notifications/notification-preferences.repository";
import {
  hasNotificationPermission,
  requestNotificationPermission,
  hasExactAlarmPermission,
  requestExactAlarmPermission
} from "@/features/notifications/notification.service";
import { rebuildBillReminderSchedules } from "@/features/notifications/bill-reminder.utils";

const themeOptions: { label: string; value: ThemeMode; description: string }[] = [
  { label: "Light", value: "light", description: "Use the light appearance" },
  { label: "Dark", value: "dark", description: "Use the dark appearance" },
  { label: "System", value: "system", description: "Follow your device settings" }
];

type ThemeColors = { [K in keyof typeof lightColors]: string };

export default function SettingsScreen() {
  const { mode, colors, setMode } = useTheme();
  const styles = createStyles(colors);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [savingAlerts, setSavingAlerts] = useState(false);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [permissionModalVisible, setPermissionModalVisible] = useState(false);
  const [exactAlarmModalVisible, setExactAlarmModalVisible] = useState(false);
  useEffect(() => {
    let active = true;

    const loadPreferences = async (checkPermission = false) => {
      try {
        let result = await notificationPreferencesRepository.get();

        if (
          checkPermission &&
          result.notificationsEnabled &&
          !(await hasNotificationPermission())
        ) {
          await notificationPreferencesRepository.updateNotificationsEnabled(false);
          await rebuildBillReminderSchedules(false);
          result = { ...result, notificationsEnabled: false };
        }

        if (active) setPreferences(result);
      } catch {
        if (active) {
          Alert.alert("Unable to load settings", "Please reopen Settings and try again.");
        }
      }
    };

    void loadPreferences(true);

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void loadPreferences(true);
      }
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

const handleNotificationsChange = async (enabled: boolean) => {
  if (!preferences || savingNotifications || savingAlerts) return;

  setSavingNotifications(true);

  try {
    if (enabled) {
      const granted = await requestNotificationPermission();

      if (!granted) {
        setPermissionModalVisible(true);
        return;
      }

      if (!(await hasExactAlarmPermission())) {
        setExactAlarmModalVisible(true);
      }
    }

    await notificationPreferencesRepository.updateNotificationsEnabled(enabled);
    await rebuildBillReminderSchedules(enabled);

    setPreferences(await notificationPreferencesRepository.get());
  } catch (error) {
    try {
      setPreferences(await notificationPreferencesRepository.get());
    } catch {}

    const message = error instanceof Error ? error.message : String(error);
    Alert.alert("Unable to update setting", message);
  } finally {
    setSavingNotifications(false);
  }
};

  const handleBudgetAlertsChange = async (enabled: boolean) => {
    if (!preferences || savingAlerts || savingNotifications) return;
    if (enabled && !preferences.notificationsEnabled) return;

    setSavingAlerts(true);

    try {
      if (enabled) {
        const granted = await requestNotificationPermission();

        if (!granted) {
          await notificationPreferencesRepository.updateNotificationsEnabled(false);
          await rebuildBillReminderSchedules(false);

          setPreferences((previous) =>
            previous ? { ...previous, notificationsEnabled: false } : previous
          );

          setPermissionModalVisible(true);
          return;
        }
      }

      await notificationPreferencesRepository.updateBudgetAlertsEnabled(enabled);
      setPreferences((previous) =>
        previous ? { ...previous, budgetAlertsEnabled: enabled } : previous
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert("Unable to update setting", message);
    } finally {
      setSavingAlerts(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <AppHeader title="Settings" subtitle="Manage your app preferences." showBack />

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          {themeOptions.map((option) => {
            const selected = mode === option.value;
            return (
              <TouchableOpacity
                key={option.value}
                style={[styles.option, selected && styles.selectedOption]}
                onPress={() => setMode(option.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
              >
                <View style={styles.optionText}>
                  <Text style={styles.optionTitle}>{option.label}</Text>
                  <Text style={styles.optionDescription}>{option.description}</Text>
                </View>
                <View style={[styles.radio, selected && styles.radioSelected]}>
                  {selected && <View style={styles.radioDot} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <View style={styles.notificationRow}>
            <View style={styles.optionText}>
              <Text style={styles.optionTitle}>Enable notifications</Text>
              <Text style={styles.optionDescription}>
                Control notifications from PaisaKeeper. Turn this off to pause all bill reminders and budget alerts.
              </Text>
            </View>
            {preferences ? (
              <Switch
                value={preferences.notificationsEnabled}
                onValueChange={handleNotificationsChange}
                disabled={savingNotifications || savingAlerts}
                trackColor={{
                  false: colors.border,
                  true: colors.primary
                }}
                thumbColor={colors.surface}
                accessibilityLabel="Notifications"
              />
            ) : (
              <ActivityIndicator size="small" color={colors.primary} />
            )}
          </View>
          <Text style={styles.optionDescription}>
            Manage bill reminders individually using the ON/OFF switch for each reminder.
          </Text>
          <View style={styles.notificationRow}>
            <View style={styles.optionText}>
              <Text style={styles.optionTitle}>Budget alerts</Text>
              <Text style={styles.optionDescription}>
                Get notified when your spending reaches 80%, 90%, or 100% of a budget.
              </Text>
            </View>
            {preferences ? (
              <Switch
                value={preferences.budgetAlertsEnabled}
                onValueChange={handleBudgetAlertsChange}
                disabled={savingAlerts || savingNotifications || !preferences.notificationsEnabled}
                trackColor={{
                  false: colors.border,
                  true: colors.primary
                }}
                thumbColor={colors.surface}
                accessibilityLabel="Budget alerts"
              />
            ) : (
              <ActivityIndicator size="small" color={colors.primary} />
            )}
          </View>
          {savingAlerts && (
            <Text style={styles.optionDescription}>Updating notification settings...</Text>
          )}
          {preferences && !preferences.notificationsEnabled && (
            <Text style={styles.notice}>
              Notifications are paused. Your bill reminder and budget alert preferences are saved.
            </Text>
          )}
        </View>

      </ScrollView>
      <ConfirmModal
        visible={permissionModalVisible}
        title="Notifications permission required"
        message="Allow notifications in your device settings to receive bill reminders and budget alerts. The Notifications switch will remain off until permission is granted."
        confirmText="Open Settings"
        cancelText="Cancel"
        confirmButtonVariant="primary"
        variant="warning"
        icon="warning"
        onConfirm={async () => {
          try {
            await Linking.openSettings();
            setPermissionModalVisible(false);
          } catch {
            Alert.alert("Unable to open settings", "Please open PaisaKeeper app settings manually.");
          }
        }}
        onCancel={() => setPermissionModalVisible(false)}
      />
<ConfirmModal
  visible={exactAlarmModalVisible}
  title="Allow precise reminders?"
  message="Android may delay bill reminders without Exact Alarm access. Allow this permission to receive reminders closer to their scheduled time. Notifications can still work without it."
  confirmText="Allow Access"
  cancelText="Not Now"
  confirmButtonVariant="primary"
  variant="warning"
  icon="warning"
  onConfirm={async () => {
    try {
      const granted = await requestExactAlarmPermission();

      setExactAlarmModalVisible(false);

      if (!granted) {
        Alert.alert(
          "Exact Alarm not enabled",
          "You can enable it later in Android app settings. Notifications remain enabled."
        );
      }
    } catch {
      setExactAlarmModalVisible(false);
      Alert.alert(
        "Unable to open settings",
        "Please enable Alarms & reminders manually in PaisaKeeper app settings."
      );
    }
  }}
  onCancel={() => setExactAlarmModalVisible(false)}
/>
    </SafeAreaView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { padding: 20, paddingBottom: 32, flexGrow: 1 },
    card: {
      backgroundColor: colors.surface,
      padding: 16,
      borderRadius: 18,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 12
    },
    option: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      gap: 12
    },
    selectedOption: {
      backgroundColor: colors.primarySoft,
      paddingHorizontal: 10,
      borderRadius: 12
    },
    optionText: { flex: 1, minWidth: 0 },
    optionTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
    optionDescription: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 18,
      marginTop: 4
    },
    radio: {
      width: 21,
      height: 21,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: colors.textMuted,
      alignItems: "center",
      justifyContent: "center"
    },
    radioSelected: { borderColor: colors.primary },
    radioDot: {
      width: 11,
      height: 11,
      borderRadius: 6,
      backgroundColor: colors.primary
    },
    notificationRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12
    },
    notice: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 18,
      marginTop: 12
    },
    infoRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
      paddingVertical: 11
    },
    infoLabel: { color: colors.textSecondary },
    infoValue: { color: colors.text, fontWeight: "600" },
    privacy: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 18,
      marginTop: 12
    }
  });
}
