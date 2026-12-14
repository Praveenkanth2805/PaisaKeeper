
import React, { useCallback, useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  Platform
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  UserRound,
  Wallet,
  PiggyBank,
  Target,
  FileText,
  Settings,
  ChevronRight,
  ShieldCheck,
  Info,
  Tags,
  CircleHelp,
  ChartNoAxesCombined, Bell, DatabaseBackup,
} from "lucide-react-native";
import { AppText } from "@/components/common/AppText";
import { AppCard } from "@/components/common/AppCard";
import { useTheme } from "@/hooks/useTheme";

type MenuItemProps = {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onPress: () => void;
  showDot?: boolean;
};

function MenuItem({
  icon,
  title,
  subtitle,
  onPress,
  showDot = false
}: MenuItemProps) {
  const { colors } = useTheme();
  const updateInfo = Updates.useUpdates();

return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuItem,
        { opacity: pressed ? 0.7 : 1 }
      ]}
    >
      <View style={[
        styles.menuIcon,
        { backgroundColor: colors.primarySoft }
      ]}>
        {icon}
      </View>
      <View style={styles.menuContent}>
        <View style={styles.menuTitleRow}>
          <AppText size={14} variant="semibold">{title}</AppText>
          {showDot ? <View style={[styles.updateDot, { backgroundColor: colors.expense }]} /> : null}
        </View>
        <AppText size={11} color={colors.textSecondary}>
          {subtitle}
        </AppText>
      </View>
      <ChevronRight
        size={19}
        color={colors.textMuted}
      />
    </Pressable>
  );
}

import { APP_CONFIG } from "@/constants/app";
import { checkLatestApkRelease } from "@/features/updates/apk-update.service";
import * as Updates from "expo-updates";

export default function MoreScreen() {
  const { colors } = useTheme();
  const updateInfo = Updates.useUpdates();
  const [hasApkUpdate, setHasApkUpdate] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    if (Platform.OS === "android") {
      checkLatestApkRelease(APP_CONFIG.version)
        .then((release) => { if (active) setHasApkUpdate(release.isUpdateAvailable); })
        .catch(() => { if (active) setHasApkUpdate(false); });
    } else {
      setHasApkUpdate(false);
    }
    return () => { active = false; };
  }, []));

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <AppText size={24} variant="bold">
            More
          </AppText>
          <AppText size={12} color={colors.textSecondary}>
            Manage your account and app preferences
          </AppText>
        </View>

        <AppCard style={styles.profileCard}>
          <View style={[
            styles.avatar,
            { backgroundColor: colors.primarySoft }
          ]}>
            <UserRound
              size={30}
              color={colors.primary}
            />
          </View>
          <View style={styles.profileInfo}>
            <AppText size={17} variant="bold">
              Personal Account
            </AppText>
            <AppText size={12} color={colors.textSecondary}>
              Your money, your control.
            </AppText>
          </View>
          <ShieldCheck
            size={21}
            color={colors.income}
          />
        </AppCard>

        <View style={styles.section}>
          <AppText size={15} variant="bold" style={styles.sectionTitle}>
            Finance management
          </AppText>
          <AppCard padding={8}>
            <MenuItem
              icon={<Wallet size={19} color={colors.primary} />}
              title="My accounts"
              subtitle="Manage your cash and bank accounts"
              onPress={() => router.push("/accounts")}
            />
            <View style={[styles.separator, { backgroundColor: colors.border }]} />
            <MenuItem
              icon={<Target size={19} color={colors.primary} />}
              title="Budgets"
              subtitle="Track your spending limits"
              onPress={() => router.push("/budgets")}
            />
            <View style={[styles.separator, { backgroundColor: colors.border }]} />
            <MenuItem
              icon={<Tags size={19} color={colors.primary} />}
              title="Manage Categories"
              subtitle="Add and organize income and expense categories"
              onPress={() => router.push("/categories")}
            />
            <View style={[styles.separator, { backgroundColor: colors.border }]} />
            <MenuItem
              icon={<PiggyBank size={19} color={colors.primary} />}
              title="Savings goals"
              subtitle="Track your savings progress"
              onPress={() => router.push("/savings")}
            />
          </AppCard>
        </View>

<View style={styles.section}>
  <AppText size={15} variant="bold" style={styles.sectionTitle}>
    Data & Backup
  </AppText>
  <AppCard padding={8}>
    <MenuItem
      icon={<DatabaseBackup size={19} color={colors.primary} />}
      title="Backup & Restore"
      subtitle="Protect and restore your financial data"
      onPress={() => router.push("/backup")}
    />
  </AppCard>
</View>

        <View style={styles.section}>
          <AppText size={15} variant="bold" style={styles.sectionTitle}>
            Reports and Analytics
          </AppText>
          <AppCard padding={8}>
            <MenuItem
              icon={<FileText size={19} color={colors.primary} />}
              title="Reports"
              subtitle="View your financial reports"
              onPress={() => router.push("/reports")}
            />
            <View style={[styles.separator, { backgroundColor: colors.border }]} />
            <MenuItem
              icon={<ChartNoAxesCombined size={19} color={colors.primary} />}
              title="Analytics"
              subtitle="Understand your spending patterns"
              onPress={() => router.push("/(tabs)/analytics")}
            />
          </AppCard>
        </View>

<View style={styles.section}>
  <AppText size={15} variant="bold" style={styles.sectionTitle}>
    Reminders
  </AppText>
  <AppCard padding={8}>
    <MenuItem
      icon={<Bell size={19} color={colors.primary} />}
      title="Bill reminders"
      subtitle="Manage upcoming bill payments"
      onPress={() => router.push("/reminders")}
    />
  </AppCard>
</View>

        <View style={styles.section}>
          <AppText size={15} variant="bold" style={styles.sectionTitle}>
            Preferences
          </AppText>
          <AppCard padding={8}>
            <MenuItem
              icon={<Settings size={19} color={colors.primary} />}
              title="Settings"
              subtitle="Manage appearance and notification preferences"
              onPress={() => router.push("/settings")}
            />
          </AppCard>
        </View>

        <View style={styles.section}>
          <AppText size={15} variant="bold" style={styles.sectionTitle}>
            Support
          </AppText>
          <AppCard padding={8}>
            <MenuItem
              icon={<CircleHelp size={19} color={colors.primary} />}
              title="Help and support"
              subtitle="Get help using PaisaKeeper"
              onPress={() => router.push("/help")}
            />
            <View style={[styles.separator, { backgroundColor: colors.border }]} />
            <MenuItem
              icon={<Info size={19} color={colors.primary} />}
              title="About PaisaKeeper"
              subtitle="Your Money. Your Control."
              showDot={hasApkUpdate || updateInfo.isUpdateAvailable || updateInfo.isUpdatePending || updateInfo.isDownloading}
              onPress={() => router.push("/about")}
            />
          </AppCard>
        </View>

        <View style={styles.footer}>
          <AppText size={13} variant="bold">
            PaisaKeeper
          </AppText>
          <AppText size={11} color={colors.textMuted}>
            Your Money. Your Control.
          </AppText>
          <AppText size={10} color={colors.textMuted}>
            Version {APP_CONFIG.version}
          </AppText>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32
  },
  header: {
    gap: 5,
    marginBottom: 20
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    marginBottom: 25
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center"
  },
  profileInfo: {
    flex: 1,
    gap: 5
  },
  section: {
    marginBottom: 22
  },
  sectionTitle: {
    marginBottom: 11
  },
  menuItem: {
    minHeight: 66,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 9,
    paddingVertical: 9
  },
  menuIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center"
  },
  menuContent: {
    flex: 1,
    gap: 4
  },
  menuTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7
  },
  updateDot: {
    width: 7,
    height: 7,
    borderRadius: 4
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 9
  },
  footer: {
    alignItems: "center",
    gap: 6,
    paddingTop: 8
  }
});






