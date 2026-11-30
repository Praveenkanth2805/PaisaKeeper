import { useEffect, useState } from "react";
import { useAccountStore } from "@/store/account.store";
import {
  View,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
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

type Props = {
  initialTransaction?: Transaction;
  onSubmit: (input: CreateTransactionInput) => void | Promise<void>;
  submitLabel?: string;
  onDelete?: () => void;
};

type FormErrors = Record<string, string>;

const paymentOptions: { label: string; value: PaymentMethod }[] = [
  { label: "UPI", value: "upi" },
  { label: "Cash", value: "cash" },
  { label: "Card", value: "card" },
  { label: "Bank", value: "bank_transfer" },
  { label: "Net Banking", value: "net_banking" },
  { label: "Other", value: "other" }
];

function formatLocalDate(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}

export function TransactionForm({
  initialTransaction,
  onSubmit,
  submitLabel = "Save transaction",
  onDelete
}: Props) {
  const { colors } = useTheme();

  const accounts = useAccountStore((state) => state.accounts);
const isAccountsHydrated = useAccountStore((state) => state.isHydrated);
const hydrateAccounts = useAccountStore((state) => state.hydrate);

const activeAccounts = accounts.filter((account) => !account.isArchived);
const accountOptions = accounts.filter(
  (account) =>
    !account.isArchived ||
    account.id === initialTransaction?.accountId ||
    account.id === initialTransaction?.destinationAccountId
);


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
  initialTransaction?.accountId ?? ""
);
const [destinationAccountId, setDestinationAccountId] = useState(
  initialTransaction?.destinationAccountId ?? ""
);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialTransaction?.paymentMethod ?? "upi"
  );
  const [date, setDate] = useState(() =>
    initialTransaction
      ? formatLocalDate(new Date(initialTransaction.transactionDate))
      : formatLocalDate(new Date())
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
  void hydrateAccounts().catch(() => {
    setErrors((previous) => ({
      ...previous,
      accounts: "Unable to load accounts. Please try again."
    }));
  });
}, [hydrateAccounts]);

useEffect(() => {
  if (!isAccountsHydrated) return;

  if (!accountId && activeAccounts.length > 0) {
    setAccountId(activeAccounts[0].id);
  }

  if (!destinationAccountId) {
    const sourceId = accountId || activeAccounts[0]?.id;
    const destination = activeAccounts.find(
      (account) => account.id !== sourceId
    );

    if (destination) setDestinationAccountId(destination.id);
  }
}, [isAccountsHydrated, accounts, accountId, destinationAccountId]);

  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.surfaceSecondary,
      borderColor: colors.border,
      color: colors.text
    }
  ];

  function clearError(field: string) {
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  function handleTypeChange(value: TransactionType) {
    setType(value);
    setCategoryId(value === "income" ? "salary" : "food");
    clearError("categoryId");
    clearError("destinationAccountId");
  }

  async function handleSubmit() {
    const nextErrors: FormErrors = {};
    const numericAmount = Number(amount);

    const validAmount =
      Number.isFinite(numericAmount) &&
      numericAmount > 0 &&
      numericAmount <= Number.MAX_SAFE_INTEGER / 100;

    const validDateFormat = /^\d{4}-\d{2}-\d{2}$/.test(date);
    const parsedDate = validDateFormat
      ? new Date(`${date}T12:00:00`)
      : new Date(NaN);

    const validDate =
      !Number.isNaN(parsedDate.getTime()) &&
      formatLocalDate(parsedDate) === date;

    if (!validAmount) {
      nextErrors.amount = "Enter a valid amount greater than zero.";
    }

    if (!validDate) {
      nextErrors.transactionDate = "Enter a valid date in YYYY-MM-DD format.";
    }

    let amountInPaise = 0;

    if (validAmount) {
      try {
        amountInPaise = rupeesToPaise(numericAmount);
      } catch {
        nextErrors.amount = "Enter a valid amount.";
      }
    }

    const input: CreateTransactionInput = {
      type,
      amount: amountInPaise,
      title: title.trim(),
      description: description.trim() || undefined,
      categoryId: type === "transfer" ? undefined : categoryId,
      accountId,
      destinationAccountId:
        type === "transfer" ? destinationAccountId : undefined,
      paymentMethod,
      transactionDate: validDate
        ? parsedDate.toISOString()
        : new Date().toISOString()
    };

    const result = transactionSchema.safeParse(input);

    if (!result.success) {
      result.error.issues.forEach((issue) => {
        const field = String(issue.path[0] ?? "");
        if (field && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      });
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await onSubmit(input);
    } catch (error) {
      setErrors((previous) => ({
        ...previous,
        submit: error instanceof Error
          ? error.message
          : "Unable to save transaction. Please try again."
      }));
    } finally {
      setIsSubmitting(false);
    }
  }

  function FieldError({ field }: { field: string }) {
    if (!errors[field]) return null;

    return (
      <AppText size={11} color="#DC2626">
        {errors[field]}
      </AppText>
    );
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
        <AppText size={13} variant="semibold">Amount (â‚¹)</AppText>
        <TextInput
          value={amount}
          onChangeText={(value) => {
            if (/^\d*\.?\d{0,2}$/.test(value)) {
              setAmount(value);
              clearError("amount");
            }
          }}
          placeholder="0.00"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
          style={[
            inputStyle,
            styles.amountInput,
            errors.amount && styles.inputError
          ]}
        />
        <FieldError field="amount" />
      </View>

      <View style={styles.field}>
        <AppText size={13} variant="semibold">Title</AppText>
        <TextInput
          value={title}
          onChangeText={(value) => {
            setTitle(value);
            clearError("title");
          }}
          placeholder="What was this transaction for?"
          placeholderTextColor={colors.textMuted}
          maxLength={100}
          style={[inputStyle, errors.title && styles.inputError]}
        />
        <FieldError field="title" />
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
                  onPress={() => {
                    setCategoryId(category.id);
                    clearError("categoryId");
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
                    {category.name}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          <FieldError field="categoryId" />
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
                    const nextDestination = activeAccounts.find(
                      (item) => item.id !== account.id
                    );
                    setDestinationAccountId(nextDestination?.id ?? "");
                  }
                  clearError("accountId");
                  clearError("destinationAccountId");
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
        <FieldError field="accountId" />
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
                  onPress={() => {
                    setDestinationAccountId(account.id);
                    clearError("destinationAccountId");
                  }}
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
          <FieldError field="destinationAccountId" />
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
                onPress={() => {
                  setPaymentMethod(option.value);
                  clearError("paymentMethod");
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
                  {option.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        <FieldError field="paymentMethod" />
      </View>

      <View style={styles.field}>
        <AppText size={13} variant="semibold">Date</AppText>
        <Pressable
          onPress={() => setShowDatePicker((previous) => !previous)}
          style={[
            inputStyle,
            {
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between"
            },
            errors.transactionDate && styles.inputError
          ]}
        >
          <AppText color={colors.text}>
            {parseLocalDate(date).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric"
            })}
          </AppText>
          <AppText color={colors.primary} size={13} variant="semibold">
            Change
          </AppText>
        </Pressable>

        {showDatePicker && (
          <DateTimePicker
            value={parseLocalDate(date)}
            mode="date"
            display={Platform.OS === "ios" ? "compact" : "default"}
            onChange={(event, selectedDate) => {
              if (Platform.OS !== "ios") {
                setShowDatePicker(false);
              }

              if (event.type === "set" && selectedDate) {
                setDate(formatLocalDate(selectedDate));
                clearError("transactionDate");
              }
            }}
          />
        )}
        <FieldError field="transactionDate" />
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

      <FieldError field="submit" />
      {onDelete ? (
        <View style={styles.actionRow}>
          <AppButton
            title={submitLabel}
            onPress={handleSubmit}
            loading={isSubmitting}
            disabled={isSubmitting}
            style={styles.actionButton}
          />
          <AppButton
            title="Delete"
            variant="danger"
            onPress={onDelete}
            disabled={isSubmitting}
            style={styles.actionButton}
          />
        </View>
      ) : (
        <AppButton
          title={submitLabel}
          onPress={handleSubmit}
          loading={isSubmitting}
          disabled={isSubmitting}
        />
      )}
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
  actionRow: {
    flexDirection: "row",
    gap: 10
  },
  actionButton: {
    flex: 1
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
  inputError: {
    borderColor: "#DC2626"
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
