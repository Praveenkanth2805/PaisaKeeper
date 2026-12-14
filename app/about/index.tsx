import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";
import { View, ScrollView, StyleSheet, Pressable, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ShieldCheck, Smartphone, CheckCircle2 } from "lucide-react-native";
import { AppText } from "@/components/common/AppText";
import { AppCard } from "@/components/common/AppCard";
import { useTheme } from "@/hooks/useTheme";
import { AppHeader } from "@/components/common/AppHeader";

import { APP_CONFIG } from "@/constants/app";
import * as Updates from "expo-updates";
import { AppButton } from "@/components/common/AppButton";
import {
  checkLatestApkRelease,
  downloadApk,
  installApk,
} from "@/features/updates/apk-update.service";

export default function AboutScreen() {
  const { colors } = useTheme();
  const updateInfo = Updates.useUpdates();
  const running = updateInfo.currentlyRunning;
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState("");
  const [updateError, setUpdateError] = useState(false);

  const [hasApkUpdate, setHasApkUpdate] = useState(false);
  const [isCheckingApk, setIsCheckingApk] = useState(true);
  const [apkCheckError, setApkCheckError] = useState(false);

  const checkApkAvailability = useCallback(async () => {
    setIsCheckingApk(true);
    setApkCheckError(false);

    try {
      if (Platform.OS !== "android") {
        setHasApkUpdate(false);
        return;
      }

      const release = await checkLatestApkRelease(APP_CONFIG.version);
      setHasApkUpdate(release.isUpdateAvailable);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";

      if (
        message === "No GitHub release is available yet." ||
        message === "The latest GitHub release does not contain an APK."
      ) {
        setHasApkUpdate(false);
      } else {
        setApkCheckError(true);
      }
    } finally {
      setIsCheckingApk(false);
    }
  }, []);

  useEffect(() => {
    void checkApkAvailability();
  }, [checkApkAvailability]);

  const hasOtaUpdate =
    updateInfo.isUpdateAvailable ||
    updateInfo.isUpdatePending ||
    updateInfo.isDownloading;

  const hasUpdate = hasApkUpdate || hasOtaUpdate;

  const isCheckingUpdates =
    isCheckingApk ||
    updateInfo.isChecking ||
    (Updates.isEnabled &&
      !updateInfo.lastCheckForUpdateTimeSinceRestart &&
      !updateInfo.checkError);

  const updateCheckFailed =
    apkCheckError ||
    Boolean(updateInfo.checkError) ||
    Boolean(updateInfo.downloadError);

  async function handleUpdate() {
    if (isUpdating) return;

    setIsUpdating(true);
    setUpdateMessage("");
    setUpdateError(false);

    try {
      let release = null;

      try {
        release = await checkLatestApkRelease(APP_CONFIG.version);
      } catch (error) {
        const message = error instanceof Error ? error.message : "";

        if (
          message !== "No GitHub release is available yet." &&
          message !== "The latest GitHub release does not contain an APK."
        ) {
          throw error;
        }
      }

      if (release?.isUpdateAvailable) {
        setUpdateMessage(`Downloading version ${release.version}...`);

        const fileUri = await downloadApk(release, (progress) => {
          setUpdateMessage(
            progress === null
              ? "Downloading APK..."
              : `Downloading APK... ${progress}%`,
          );
        });

        setUpdateMessage("Opening Android installer...");
        await installApk(fileUri);
        setUpdateMessage(
          "APK downloaded. Complete the installation to update PaisaKeeper.",
        );
        return;
      }

      if (updateInfo.isUpdatePending) {
        await Updates.reloadAsync();
        return;
      }

      if (Updates.isEnabled) {
        const check = await Updates.checkForUpdateAsync();

        if (check.isAvailable) {
          setUpdateMessage("Downloading app update...");
          await Updates.fetchUpdateAsync();
          await Updates.reloadAsync();
          return;
        }
      }

      setUpdateMessage("You're using the latest version.");
    } catch (error) {
      setUpdateError(true);
      setUpdateMessage(
        error instanceof Error
          ? error.message
          : "Update failed. Please try again.",
      );
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <View style={styles.header}>
        <AppHeader title="About" subtitle="About PaisaKeeper" showBack />
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.hero}>
          <View
            style={[styles.logoWrapper, { backgroundColor: colors.primary }]}
          >
            <Image
              source={require("../../assets/icons/notification.png")}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
          <AppText size={25} variant="bold">
            PaisaKeeper
          </AppText>
          <AppText size={13} color={colors.textSecondary}>
            Your Money. Your Control.
          </AppText>
          <View
            style={[
              styles.version,
              { backgroundColor: colors.surfaceSecondary },
            ]}
          >
            <AppText size={11} color={colors.textSecondary} variant="medium">
              Version {APP_CONFIG.version}
            </AppText>
          </View>
        </View>

        <AppCard padding={16} style={styles.infoCard}>
          <AppText size={15} variant="bold">
            About the app
          </AppText>
          <AppText
            size={13}
            color={colors.textSecondary}
            style={styles.description}
          >
            PaisaKeeper helps you take control of your money with a simple way
            to record transactions, manage budgets, track savings goals and stay
            on top of bill reminders. Understand your spending and make more
            informed financial decisions.
          </AppText>
        </AppCard>

        <AppText size={15} variant="bold" style={styles.sectionTitle}>
          App update
        </AppText>

        <AppCard padding={16} style={styles.infoCard}>
          {isCheckingUpdates ? (
            <AppText size={12} color={colors.textSecondary}>
              Checking for updates...
            </AppText>
          ) : hasUpdate ? (
            <AppButton
              title="Update now"
              onPress={handleUpdate}
              loading={isUpdating}
              disabled={isUpdating || updateInfo.isDownloading}
            />
          ) : updateCheckFailed ? (
            <AppText size={12} color={colors.expense}>
              Unable to check for updates. Please check your internet
              connection.
            </AppText>
          ) : (
            <View style={[styles.feature, { alignItems: "center" }]}>
              <CheckCircle2 size={23} color="#16A34A" />
              <View style={styles.featureText}>
                <AppText size={13} variant="semibold">
                  You're using the latest version
                </AppText>
                <AppText size={12} color={colors.textSecondary}>
                  PaisaKeeper is up to date.
                </AppText>
              </View>
            </View>
          )}

          {updateMessage ? (
            <AppText
              size={12}
              color={updateError ? colors.expense : colors.textSecondary}
              style={{ marginTop: 10 }}
            >
              {updateMessage}
            </AppText>
          ) : null}

          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />

          <View style={styles.feature}>
            <View style={styles.featureText}>
              <AppText size={13} variant="semibold">
                App version
              </AppText>
              <AppText size={12} color={colors.textSecondary}>
                {APP_CONFIG.version}
              </AppText>
            </View>
          </View>

          <View style={styles.feature}>
            <View style={styles.featureText}>
              <AppText size={13} variant="semibold">
                Update channel
              </AppText>
              <AppText size={12} color={colors.textSecondary}>
                {running.channel ?? "Not available"}
              </AppText>
            </View>
          </View>

          <View style={styles.feature}>
            <View style={styles.featureText}>
              <AppText size={13} variant="semibold">
                Runtime version
              </AppText>
              <AppText size={12} color={colors.textSecondary}>
                {running.runtimeVersion ?? "Not available"}
              </AppText>
            </View>
          </View>

          <View style={styles.feature}>
            <View style={styles.featureText}>
              <AppText size={13} variant="semibold">
                Current update ID
              </AppText>
              <AppText size={11} color={colors.textSecondary}>
                {running.updateId ?? "Embedded update"}
              </AppText>
            </View>
          </View>

          <View style={styles.feature}>
            <View style={styles.featureText}>
              <AppText size={13} variant="semibold">
                Launch type
              </AppText>
              <AppText size={12} color={colors.textSecondary}>
                {running.isEmbeddedLaunch
                  ? "Embedded build"
                  : "Downloaded update"}
              </AppText>
            </View>
          </View>

          {updateInfo.downloadedUpdate?.updateId ? (
            <View style={styles.feature}>
              <View style={styles.featureText}>
                <AppText size={13} variant="semibold">
                  Downloaded update ID
                </AppText>
                <AppText size={11} color={colors.textSecondary}>
                  {updateInfo.downloadedUpdate.updateId}
                </AppText>
              </View>
            </View>
          ) : null}
        </AppCard>

        <AppText size={15} variant="bold" style={styles.sectionTitle}>
          Privacy & storage
        </AppText>

        <AppCard padding={16} style={styles.infoCard}>
          <View style={styles.feature}>
            <View
              style={[
                styles.featureIcon,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <ShieldCheck size={20} color={colors.primary} />
            </View>
            <View style={styles.featureText}>
              <AppText size={13} variant="semibold">
                Local data storage
              </AppText>
              <AppText size={12} color={colors.textSecondary}>
                Your financial records are stored locally on your device. You
                remain in control of your personal finance data.
              </AppText>
            </View>
          </View>
          <View
            style={[styles.separator, { backgroundColor: colors.border }]}
          />

          <View style={styles.feature}>
            <View
              style={[
                styles.featureIcon,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Smartphone size={20} color={colors.primary} />
            </View>
            <View style={styles.featureText}>
              <AppText size={13} variant="semibold">
                Manual Google Drive Backup
              </AppText>
              <AppText size={12} color={colors.textSecondary}>
                Your financial records are stored locally on your device. You
                can manually back up and restore your data using Google Drive
                whenever needed. PaisaKeeper does not automatically sync your
                records across devices. Without a backup, uninstalling the app
                or clearing its data may permanently remove your records.
              </AppText>
            </View>
          </View>
        </AppCard>

        <View style={styles.footer}>
          <AppText size={12} color={colors.textSecondary}>
            Made with care, for better money management.
          </AppText>
          <AppText
            size={11}
            color={colors.textMuted}
            style={{ textAlign: "center" }}
          >
            Copyright © {new Date().getFullYear()} Praveenkanth G. All rights
            reserved.
          </AppText>
          <AppText size={10} color={colors.textMuted}>
            PaisaKeeper · Version {APP_CONFIG.version}
          </AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 35,
  },
  hero: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 30,
  },
  logoWrapper: {
    width: 98,
    height: 98,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 82,
    height: 82,
    marginBottom: 8,
  },
  version: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 4,
  },
  infoCard: {
    marginBottom: 22,
  },
  description: {
    lineHeight: 20,
    marginTop: 9,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  feature: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 5,
  },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: {
    flex: 1,
    gap: 5,
    paddingTop: 2,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 14,
  },
  footer: {
    alignItems: "center",
    gap: 9,
    marginTop: 12,
  },
});
