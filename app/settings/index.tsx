
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { X } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import { useTheme } from "@/hooks/useTheme";
import { type ThemeMode } from "@/store/theme.store";
import { lightColors } from "@/theme/colors";
import {
  notificationPreferencesRepository,
  type NotificationPreferences
} from "@/features/notifications/notification-preferences.repository";
import { requestNotificationPermission } from "@/features/notifications/notification.service";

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

  useEffect(() => {
    let active = true;

    notificationPreferencesRepository.get()
      .then((result) => {
        if (active) setPreferences(result);
      })
      .catch(() => {
        if (active) {
          Alert.alert("Unable to load settings", "Please reopen Settings and try again.");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const handleBudgetAlertsChange = async (enabled: boolean) => {
    if (!preferences || savingAlerts) return;

    if (enabled && !preferences.notificationsEnabled) {
      Alert.alert(
        "Notifications disabled",
        "Enable notifications before turning on budget alerts."
      );
      return;
    }

    setSavingAlerts(true);

    try {
      if (enabled) {
        const granted = await requestNotificationPermission();

        if (!granted) {
          Alert.alert(
            "Permission required",
            "Allow notifications in your device settings to receive budget alerts."
          );
          return;
        }
      }

      await notificationPreferencesRepository.updateBudgetAlertsEnabled(enabled);
      setPreferences((previous) =>
        previous ? { ...previous, budgetAlertsEnabled: enabled } : previous
      );
    } catch (error) {
      const message =
    error instanceof Error ? error.message : String(error);

  Alert.alert("Unable to update setting", message);
    } finally {
      setSavingAlerts(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <AppHeader title="Settings" subtitle="Make PaisaKeeper work the way you like." showBack />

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
              <Text style={styles.optionTitle}>Budget alerts</Text>
              <Text style={styles.optionDescription}>
                Get notified when your spending reaches 80%, 90% and 100% of a budget.
              </Text>
            </View>
            {preferences ? (
              <Switch
                value={preferences.budgetAlertsEnabled}
                onValueChange={handleBudgetAlertsChange}
                disabled={savingAlerts || !preferences.notificationsEnabled}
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
              Notifications are disabled in your app preferences.
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>About PaisaKeeper</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>App name</Text>
            <Text style={styles.infoValue}>PaisaKeeper</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Version</Text>
            <Text style={styles.infoValue}>1.0.0</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Storage</Text>
            <Text style={styles.infoValue}>On this device</Text>
          </View>
          <Text style={styles.privacy}>
            Your financial records are stored locally on this device. Cloud sync is not enabled yet.
          </Text>
        </View>
      </ScrollView>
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
