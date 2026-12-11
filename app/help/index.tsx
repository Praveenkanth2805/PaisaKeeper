
import { useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronDown, CircleHelp } from "lucide-react-native";
import { AppText } from "@/components/common/AppText";
import { AppCard } from "@/components/common/AppCard";
import { useTheme } from "@/hooks/useTheme";
import { AppHeader } from "@/components/common/AppHeader";


const faqs = [
  {
    question: "How do I add a transaction?",
    answer: "Go to the Transactions section and tap Add Transaction. Select Income, Expense or Transfer, enter the amount and required details, then save your transaction."
  },
  {
    question: "How can I edit or delete a transaction?",
    answer: "Open your transaction list and select the transaction you want to manage. Use the available edit or delete option to update or remove the record."
  },
  {
    question: "How do I create a budget?",
    answer: "Open Budgets, tap Add and choose a category with your spending limit. PaisaKeeper tracks your expenses against that limit so you can monitor your spending."
  },
  {
    question: "How do I track my savings goals?",
    answer: "Open Savings Goals and create a goal with a name and target amount. Add contributions whenever you save money to track your progress and remaining amount."
  },
  {
    question: "How do bill reminders work?",
    answer: "Create a reminder with the bill details and choose its schedule. Depending on the selected frequency, PaisaKeeper can remind you about upcoming payments through notifications."
  },
  {
    question: "Why am I not receiving notifications?",
    answer: "Make sure notifications are allowed for PaisaKeeper in your device settings. Also check battery restrictions and notification settings that may prevent scheduled reminders from appearing."
  },
  {
    question: "Where is my financial data stored?",
    answer: "Your financial records are stored locally on your device using SQLite. You can manually back up and restore your data using Google Drive whenever needed. PaisaKeeper does not automatically sync your records across devices."
  },
  {
    question: "How can I back up or restore my data?",
    answer: "Open the Backup & Restore section in PaisaKeeper to manually back up your financial data to Google Drive. You can restore your records from a previously created backup whenever needed. Keep your backup password safe, as it is required to protect and recover your backup."
  },
  {
    question: "Can I change the app theme?",
    answer: "Open Profile and go to Settings. Choose Light, Dark or System to change the app's appearance."
  },
  {
    question: "Will my data remain if I uninstall the app?",
    answer: "Uninstalling the app or clearing its data may permanently remove locally stored records. Create and verify a backup before uninstalling or resetting your device."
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
        <AppHeader title="Help & Support" subtitle="Find answers to common questions" showBack />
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
    paddingHorizontal: 20,
    paddingTop: 12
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
