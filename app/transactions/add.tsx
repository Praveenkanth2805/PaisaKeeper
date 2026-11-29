import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import { TransactionForm } from "@/components/transactions/TransactionForm";
import { useTransactionStore } from "@/store/transaction.store";
import { useTheme } from "@/hooks/useTheme";
import { View, StyleSheet } from "react-native";

export default function AddTransactionScreen() {
  const { colors } = useTheme();
  const addTransaction = useTransactionStore((state) => state.addTransaction);

  function handleSubmit(input: Parameters<typeof addTransaction>[0]) {
    try {
      addTransaction(input);
      router.replace("/(tabs)/activity");
    } catch (error) {
      throw error;
    }
  }

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={styles.header}>
        <AppHeader
          title="Add transaction"
          subtitle="Record your income or expenses"
        />
      </View>
      <TransactionForm onSubmit={handleSubmit} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12
  }
});