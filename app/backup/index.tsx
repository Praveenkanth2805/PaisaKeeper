import { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { Cloud, UserRound, RefreshCw } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import { useTheme } from "@/hooks/useTheme";

export default function BackupScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [backupEnabled, setBackupEnabled] = useState(true);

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

        <View style={styles.card}>
          <View style={styles.sectionHeading}>
            <Cloud size={21} color={colors.primary} />
            <Text style={styles.sectionTitle}>Google Drive Backup</Text>
          </View>

          <Text style={styles.description}>
            Keep your PaisaKeeper data backed up securely in your Google Drive.
            Connect your Google account to get started.
          </Text>

          <View style={styles.accountRow}>
            <View style={styles.accountIcon}>
              <UserRound size={21} color={colors.primary} />
            </View>
            <View style={styles.accountDetails}>
              <Text style={styles.accountTitle}>Google account</Text>
              <Text style={styles.accountStatus}>Not connected</Text>
            </View>
            <TouchableOpacity
              style={styles.connectButton}
              onPress={() =>
                Alert.alert(
                  "Coming soon",
                  "Google account connection will be available after Google OAuth implementation."
                )
              }
              accessibilityRole="button"
            >
              <Text style={styles.connectButtonText}>Connect</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.settingDivider} />

          <View style={styles.toggleRow}>
            <View style={styles.toggleDetails}>
              <Text style={styles.accountTitle}>Automatic Backup</Text>
              <Text style={styles.settingDescription}>
                Keep automatic backup enabled for your account.
              </Text>
            </View>
            <Switch
              value={backupEnabled}
              onValueChange={setBackupEnabled}
              trackColor={{
                false: colors.border,
                true: colors.primary
              }}
              thumbColor={colors.white}
              accessibilityLabel="Automatic Backup"
            />
          </View>

          <Text style={styles.backupNote}>
            Connect your Google account to activate cloud backup. Your
            automatic backup preference is not saved yet.
          </Text>

          <View style={styles.settingDivider} />

          <View style={styles.lastBackupRow}>
            <View>
              <Text style={styles.accountTitle}>Last Backup</Text>
              <Text style={styles.settingDescription}>Not backed up yet</Text>
            </View>
            <RefreshCw size={19} color={colors.textMuted} />
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() =>
              Alert.alert(
                "Google Drive Backup",
                "Connect your Google account first. Cloud backup will be available after Google Drive integration is completed."
              )
            }
            accessibilityRole="button"
          >
            <Cloud size={18} color={colors.white} />
            <Text style={styles.primaryButtonText}>Back Up Now</Text>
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
    accountRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      paddingVertical: 8
    },
    accountIcon: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: colors.primarySoft,
      alignItems: "center",
      justifyContent: "center"
    },
    accountDetails: {
      flex: 1,
      gap: 4
    },
    accountTitle: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "700"
    },
    accountStatus: {
      color: colors.textMuted,
      fontSize: 12
    },
    connectButton: {
      borderWidth: 1,
      borderColor: colors.primary,
      borderRadius: 9,
      paddingHorizontal: 13,
      paddingVertical: 8
    },
    connectButtonText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "700"
    },
    settingDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 14
    },
    toggleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12
    },
    toggleDetails: {
      flex: 1,
      gap: 4
    },
    settingDescription: {
      color: colors.textSecondary,
      fontSize: 11,
      lineHeight: 17
    },
    backupNote: {
      color: colors.textMuted,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 8
    },
    lastBackupRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between"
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
    }
  });
}