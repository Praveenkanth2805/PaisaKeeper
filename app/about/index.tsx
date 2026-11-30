
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, Wallet, ShieldCheck, Smartphone } from "lucide-react-native";
import { AppText } from "@/components/common/AppText";
import { AppCard } from "@/components/common/AppCard";
import { useTheme } from "@/hooks/useTheme";

export default function AboutScreen() {
  const { colors } = useTheme();

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={[styles.backButton, { backgroundColor: colors.surface }]}
        >
          <ArrowLeft size={21} color={colors.text} />
        </Pressable>
        <View style={styles.headerText}>
          <AppText size={21} variant="bold">About</AppText>
          <AppText size={12} color={colors.textSecondary}>
            About PaisaKeeper
          </AppText>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.hero}>
          <View style={[styles.logo, { backgroundColor: colors.primarySoft }]}>
            <Wallet size={38} color={colors.primary} />
          </View>
          <AppText size={25} variant="bold">PaisaKeeper</AppText>
          <AppText size={13} color={colors.textSecondary}>
            Your Money. Your Control.
          </AppText>
          <View style={[styles.version, { backgroundColor: colors.surfaceSecondary }]}>
            <AppText size={11} color={colors.textSecondary} variant="medium">
              Version 1.0.0
            </AppText>
          </View>
        </View>

        <AppCard padding={16} style={styles.infoCard}>
          <AppText size={15} variant="bold">About the app</AppText>
          <AppText size={13} color={colors.textSecondary} style={styles.description}>
            PaisaKeeper is a personal finance tracker designed to help you manage your income, expenses, budgets, savings goals and bill reminders in one place.
          </AppText>
        </AppCard>

        <AppText size={15} variant="bold" style={styles.sectionTitle}>
          Privacy & storage
        </AppText>

        <AppCard padding={16} style={styles.infoCard}>
          <View style={styles.feature}>
            <View style={[styles.featureIcon, { backgroundColor: colors.primarySoft }]}>
              <ShieldCheck size={20} color={colors.primary} />
            </View>
            <View style={styles.featureText}>
              <AppText size={13} variant="semibold">Local data storage</AppText>
              <AppText size={12} color={colors.textSecondary}>
                Your financial records are stored locally on your device.
              </AppText>
            </View>
          </View>

          <View style={[styles.separator, { backgroundColor: colors.border }]} />

          <View style={styles.feature}>
            <View style={[styles.featureIcon, { backgroundColor: colors.primarySoft }]}>
              <Smartphone size={20} color={colors.primary} />
            </View>
            <View style={styles.featureText}>
              <AppText size={13} variant="semibold">No cloud synchronisation</AppText>
              <AppText size={12} color={colors.textSecondary}>
                Your records are not currently synchronised to a cloud account. Uninstalling the app or clearing its data may remove locally stored records.
              </AppText>
            </View>
          </View>
        </AppCard>

        <View style={styles.footer}>
          <AppText size={12} color={colors.textSecondary}>
            Made with care.
          </AppText>
          <AppText
            size={11}
            color={colors.textMuted}
            style={{ textAlign: "center" }}
            >
            Copyright © 2026 Praveenkanth G. All rights reserved.
          </AppText>
          <AppText size={10} color={colors.textMuted}>
            PaisaKeeper · Version 1.0.0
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center"
  },
  headerText: {
    flex: 1,
    gap: 4
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 35
  },
  hero: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 30
  },
  logo: {
    width: 82,
    height: 82,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8
  },
  version: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 4
  },
  infoCard: {
    marginBottom: 22
  },
  description: {
    lineHeight: 20,
    marginTop: 9
  },
  sectionTitle: {
    marginBottom: 12
  },
  feature: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 5
  },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center"
  },
  featureText: {
    flex: 1,
    gap: 5,
    paddingTop: 2
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 14
  },
  footer: {
    alignItems: "center",
    gap: 9,
    marginTop: 12
  }
});
