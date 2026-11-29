import { useState } from "react";
import {
  View,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  Alert
} from "react-native";
import { AppText } from "@/components/common/AppText";
import { AppButton } from "@/components/common/AppButton";
import { useTheme } from "@/hooks/useTheme";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/constants/categories";
import { rupeesToPaise } from "@/utils/currency";
import { transactionSchema } from "@/utils/validation";
import type {
  Transaction,
  CreateTransactionInput,
  TransactionType,
  PaymentMethod
} from "@/types/transaction.types";
import { radius, spacing } from "@/theme";

export const DEFAULT_ACCOUNT_ID = "11111111-1111-4111-8111-111111111111";
export const SECOND_ACCOUNT_ID = "22222222-2222-4222-8222-222222222222";

type Props = {
  initialTransaction?: Transaction;
  onSubmit: (input: CreateTransactionInput) => void;
  submitLabel?: string;
};

const accountOptions = [
  { id: DEFAULT_ACCOUNT_ID, name: "Main Bank" },
  { id: SECOND_ACCOUNT_ID, name: "Cash Wallet" }
];

const paymentOptions: { label: string; value: PaymentMethod }[] = [
  { label: "UPI", value: "upi" },
  { label: "Cash", value: "cash" },
  { label: "Card", value: "card" },
  { label: "Bank", value: "bank_transfer" },
  { label: "Net Banking", value: "net_banking" },
  { label: "Other", value: "other" }
];

export function TransactionForm({
  initialTransaction,
  onSubmit,
  submitLabel = "Save transaction"
}: Props) {
  const { colors } = useTheme();

  const [type, setType] = useState<TransactionType>(
    initialTransaction?.type ?? "expense"
  );
  const [title, setTitle] = useState(initialTransaction?.title ?? "");
  const [amount, setAmount] = useState(
    initialTransaction
      ? String(initialTransaction.amount / 100)
      : ""
  );
  const [description, setDescription] = useState(
    initialTransaction?.description ?? ""
  );
  const [categoryId, setCategoryId] = useState(
    initialTransaction?.categoryId ?? "food"
  );
  const [accountId, setAccountId] = useState(
    initialTransaction?.accountId ?? DEFAULT_ACCOUNT_ID
  );
  const [destinationAccountId, setDestinationAccountId] = useState(
    initialTransaction?.destinationAccountId ?? SECOND_ACCOUNT_ID
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialTransaction?.paymentMethod ?? "upi"
  );
  const [date, setDate] = useState(
    initialTransaction?.transactionDate.slice(0, 10) ??
      new Date().toISOString().slice(0, 10)
  );

  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.surfaceSecondary,
      borderColor: colors.border,
      color: colors.text
    }
  ];

  function handleTypeChange(value: TransactionType) {
    setType(value);
    setCategoryId(value === "income" ? "salary" : "food");
  }

  function handleSubmit() {
    try {
      const numericAmount = Number(amount);

      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        Alert.alert("Invalid amount", "Enter an amount greater than zero.");
        return;
      }

      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        Alert.alert("Invalid date", "Use the YYYY-MM-DD date format.");
        return;
      }

      const parsedDate = new Date(`${date}T12:00:00`);

      if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== date
      ) {
        Alert.alert("Invalid date", "Enter a valid calendar date.");
        return;
      }

      const input: CreateTransactionInput = {
        type,
        amount: rupeesToPaise(numericAmount),
        title: title.trim(),
        description: description.trim() || undefined,
        categoryId: type === "transfer" ? undefined : categoryId,
        accountId,
        destinationAccountId:
          type === "transfer" ? destinationAccountId : undefined,
        paymentMethod,
        transactionDate: parsedDate.toISOString()
      };

      transactionSchema.parse(input);
      onSubmit(input);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Please check your details.";
      Alert.alert("Unable to save transaction", message);
    }
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      <AppText size={13} variant="semibold">Transaction type</AppText>
      <View style={styles.typeRow}>
        {(["expense", "income", "transfer"] as const).map((item) => {
          const selected = type === item;

          return (
            <Pressable
              key={item}
              onPress={() => handleTypeChange(item)}
              style={[
                styles.typeButton,
                {
                  backgroundColor: selected ? colors.primary : colors.surface,
                  borderColor: selected ? colors.primary : colors.border
                }
              ]}
            >
              <AppText
                color={selected ? "#FFFFFF" : colors.textSecondary}
                size={13}
                variant="semibold"
              >
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.field}>
        <AppText size={13} variant="semibold">Amount (₹)</AppText>
        <TextInput
          value={amount}
          onChangeText={(value) => {
            if (/^\d*\.?\d{0,2}$/.test(value)) setAmount(value);
          }}
          placeholder="0.00"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
          style={[inputStyle, styles.amountInput]}
        />
      </View>

      <View style={styles.field}>
        <AppText size={13} variant="semibold">Title</AppText>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="What was this transaction for?"
          placeholderTextColor={colors.textMuted}
          maxLength={100}
          style={inputStyle}
        />
      </View>

      {type !== "transfer" && (
        <View style={styles.field}>
          <AppText size={13} variant="semibold">Category</AppText>
          <View style={styles.chipGrid}>
            {categories.map((category) => {
              const selected = categoryId === category.id;

              return (
                <Pressable
                  key={category.id}
                  onPress={() => setCategoryId(category.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.primarySoft : colors.surface,
                      borderColor: selected ? colors.primary : colors.border
                    }
                  ]}
                >
                  <AppText
                    size={12}
                    color={selected ? colors.primary : colors.textSecondary}
                    variant="medium"
                  >
                    {category.name}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <View style={styles.field}>
        <AppText size={13} variant="semibold">
          {type === "transfer" ? "From account" : "Account"}
        </AppText>
        <View style={styles.chipGrid}>
          {accountOptions.map((account) => {
            const selected = accountId === account.id;

            return (
              <Pressable
                key={account.id}
                onPress={() => {
                  setAccountId(account.id);
                  if (destinationAccountId === account.id) {
                    setDestinationAccountId(
                      account.id === DEFAULT_ACCOUNT_ID
                        ? SECOND_ACCOUNT_ID
                        : DEFAULT_ACCOUNT_ID
                    );
                  }
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? colors.primarySoft : colors.surface,
                    borderColor: selected ? colors.primary : colors.border
                  }
                ]}
              >
                <AppText
                  size={12}
                  color={selected ? colors.primary : colors.textSecondary}
                  variant="medium"
                >
                  {account.name}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {type === "transfer" && (
        <View style={styles.field}>
          <AppText size={13} variant="semibold">To account</AppText>
          <View style={styles.chipGrid}>
            {accountOptions.map((account) => {
              const selected = destinationAccountId === account.id;

              return (
                <Pressable
                  key={account.id}
                  disabled={account.id === accountId}
                  onPress={() => setDestinationAccountId(account.id)}
                  style={[
                    styles.chip,
                    {
                      opacity: account.id === accountId ? 0.35 : 1,
                      backgroundColor: selected ? colors.primarySoft : colors.surface,
                      borderColor: selected ? colors.primary : colors.border
                    }
                  ]}
                >
                  <AppText
                    size={12}
                    color={selected ? colors.primary : colors.textSecondary}
                    variant="medium"
                  >
                    {account.name}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      <View style={styles.field}>
        <AppText size={13} variant="semibold">Payment method</AppText>
        <View style={styles.chipGrid}>
          {paymentOptions.map((option) => {
            const selected = paymentMethod === option.value;

            return (
              <Pressable
                key={option.value}
                onPress={() => setPaymentMethod(option.value)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? colors.primarySoft : colors.surface,
                    borderColor: selected ? colors.primary : colors.border
                  }
                ]}
              >
                <AppText
                  size={12}
                  color={selected ? colors.primary : colors.textSecondary}
                  variant="medium"
                >
                  {option.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <AppText size={13} variant="semibold">Date</AppText>
        <TextInput
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.textMuted}
          style={inputStyle}
          maxLength={10}
          autoCapitalize="none"
        />
      </View>

      <View style={styles.field}>
        <AppText size={13} variant="semibold">Note (optional)</AppText>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Add a note..."
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={500}
          style={[inputStyle, styles.textArea]}
        />
      </View>

      <AppButton title={submitLabel} onPress={handleSubmit} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    paddingBottom: 36,
    gap: 19
  },
  field: {
    gap: 9
  },
  typeRow: {
    flexDirection: "row",
    gap: 8
  },
  typeButton: {
    flex: 1,
    minHeight: 43,
    borderWidth: 1,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center"
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    fontSize: 14
  },
  amountInput: {
    minHeight: 60,
    fontSize: 24,
    fontWeight: "700"
  },
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  chip: {
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: 13,
    paddingVertical: 10
  },
  textArea: {
    minHeight: 90,
    paddingTop: 12,
    textAlignVertical: "top"
  }
});