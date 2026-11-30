
import { useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, ChevronDown, CircleHelp } from "lucide-react-native";
import { AppText } from "@/components/common/AppText";
import { AppCard } from "@/components/common/AppCard";
import { useTheme } from "@/hooks/useTheme";

const faqs = [
  {
    question: "How do I add a transaction?",
    answer: "Open the Transactions tab and tap Add Transaction. Choose Income, Expense or Transfer, enter the details and save."
  },
  {
    question: "How do budgets work?",
    answer: "Create a budget by setting a spending limit and selecting a category. You can track your spending against that limit in the Budgets section."
  },
  {
    question: "How can I track my savings?",
    answer: "Create a savings goal, enter its target amount and add contributions as you save. Your progress will be displayed in the Savings section."
  },
  {
    question: "How do bill reminders work?",
    answer: "Create a reminder with the bill name, amount, due date and repeat frequency. Enable notifications to receive scheduled reminders."
  },
  {
    question: "Why am I not receiving notifications?",
    answer: "Check that notification permission is enabled for PaisaKeeper in your device settings. Battery restrictions and device notification settings may also affect delivery."
  },
  {
    question: "Where is my financial data stored?",
    answer: "Your financial records are stored locally on your device using SQLite. PaisaKeeper does not currently provide cloud synchronisation. Clearing app data or uninstalling the app may permanently remove your records."
  },
  {
    question: "Can I change the app appearance?",
    answer: "Open Profile → Settings to choose Light, Dark or System theme."
  }
];

export default function HelpScreen() {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState<number | null>(0);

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
          <AppText size={21} variant="bold">Help & Support</AppText>
          <AppText size={12} color={colors.textSecondary}>
            Find answers to common questions
          </AppText>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={[styles.intro, { backgroundColor: colors.primarySoft }]}>
          <CircleHelp size={28} color={colors.primary} />
          <View style={styles.introText}>
            <AppText size={15} variant="bold">How can we help?</AppText>
            <AppText size={12} color={colors.textSecondary}>
              Browse these frequently asked questions to learn how to use PaisaKeeper.
            </AppText>
          </View>
        </View>

        <AppText size={15} variant="bold" style={styles.sectionTitle}>
          Frequently asked questions
        </AppText>

        <AppCard padding={8}>
          {faqs.map((item, index) => {
            const isOpen = expanded === index;

            return (
              <View key={item.question}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                  onPress={() => setExpanded(isOpen ? null : index)}
                  style={styles.question}
                >
                  <AppText size={13} variant="semibold" style={styles.questionText}>
                    {item.question}
                  </AppText>
                  <ChevronDown
                    size={19}
                    color={colors.textMuted}
                    style={{ transform: [{ rotate: isOpen ? "180deg" : "0deg" }] }}
                  />
                </Pressable>

                {isOpen && (
                  <View style={styles.answer}>
                    <AppText size={12} color={colors.textSecondary}>
                      {item.answer}
                    </AppText>
                  </View>
                )}

                {index < faqs.length - 1 && (
                  <View style={[styles.separator, { backgroundColor: colors.border }]} />
                )}
              </View>
            );
          })}
        </AppCard>

        <View style={styles.footer}>
          <AppText size={12} color={colors.textMuted}>
            Need more information?
          </AppText>
          <AppText size={12} color={colors.textSecondary}>
            More help resources may be added in future updates.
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
    paddingBottom: 18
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
    paddingBottom: 30
  },
  intro: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 17,
    borderRadius: 18,
    marginBottom: 25
  },
  introText: {
    flex: 1,
    gap: 5
  },
  sectionTitle: {
    marginBottom: 12
  },
  question: {
    minHeight: 55,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 12
  },
  questionText: {
    flex: 1
  },
  answer: {
    paddingHorizontal: 10,
    paddingBottom: 15
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 10
  },
  footer: {
    alignItems: "center",
    gap: 6,
    marginTop: 25
  }
});
