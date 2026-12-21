import { useEffect, useMemo, useState } from "react";
import { useAccountStore } from "@/store/account.store";
import {
  View,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { AppText } from "@/components/common/AppText";
import { AppButton } from "@/components/common/AppButton";
import { useTheme } from "@/hooks/useTheme";
import { useCategoryStore } from "@/store/category.store";
import type { Category } from "@/types/category.types";
import { ALL_CATEGORIES } from "@/constants/categories";
import {
  BriefcaseBusiness, Car, ChartNoAxesCombined, Check, CircleEllipsis,
  Clapperboard, Gift, GraduationCap, HeartPulse, Plus, Receipt,
  ShoppingBag, Store, Utensils, X
} from "lucide-react-native";
import { rupeesToPaise } from "@/utils/currency";
import { transactionSchema } from "@/utils/validation";
import type {
  Transaction,
  CreateTransactionInput,
  TransactionType,
  PaymentMethod
} from "@/types/transaction.types";
import { radius, spacing } from "@/theme";
import { transactionRepository } from "@/database/repositories/transaction.repository";

type Props = {
  initialTransaction?: Transaction;
  onSubmit: (input: CreateTransactionInput) => void | Promise<void>;
  submitLabel?: string;
  onCancel?: () => void;
};

type FormErrors = Record<string, string>;
const categoryIconOptions = [
  { name: "utensils", Icon: Utensils },
  { name: "car", Icon: Car },
  { name: "shopping-bag", Icon: ShoppingBag },
  { name: "receipt", Icon: Receipt },
  { name: "heart-pulse", Icon: HeartPulse },
  { name: "graduation-cap", Icon: GraduationCap },
  { name: "clapperboard", Icon: Clapperboard },
  { name: "circle-ellipsis", Icon: CircleEllipsis },
  { name: "briefcase-business", Icon: BriefcaseBusiness },
  { name: "store", Icon: Store },
  { name: "chart-no-axes-combined", Icon: ChartNoAxesCombined },
  { name: "gift", Icon: Gift }
] as const;

const categoryColorOptions = [
  "#F59E0B", "#3B82F6", "#A855F7", "#EC4899",
  "#EF4444", "#6366F1", "#14B8A6", "#64748B",
  "#16A34A", "#0D9488", "#2563EB", "#D946EF",
  "#EA580C", "#0891B2", "#7C3AED", "#475569"
];

type CategoryIconName = typeof categoryIconOptions[number]["name"];
const defaultCategoryIds = new Set(ALL_CATEGORIES.map((category) => category.id));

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
  onCancel
}: Props) {
  const { colors } = useTheme();
  const storedCategories = useCategoryStore((state) => state.categories);
  const hydrateCategories = useCategoryStore((state) => state.hydrate);
  const addCategory = useCategoryStore((state) => state.addCategory);

  const accounts = useAccountStore((state) => state.accounts);
const isAccountsHydrated = useAccountStore((state) => state.isHydrated);
const hydrateAccounts = useAccountStore((state) => state.hydrate);

const activeAccounts = accounts.filter((account) => !account.isArchived);
const accountOptions = accounts.filter(
  (account) =>
    ((!account.isArchived && account.transactionPermission !== "disabled") ||
      account.id === initialTransaction?.accountId ||
      account.id === initialTransaction?.destinationAccountId) &&
    (type === "transfer"
      ? account.transactionPermission === "full" || account.id === initialTransaction?.accountId || account.id === initialTransaction?.destinationAccountId
      : type !== "expense" || account.transactionPermission !== "income_only")
);
const selectedAccount = accounts.find((account) => account.id === accountId);
const typeAllowed = (value: TransactionType) => {
  if (!selectedAccount || selectedAccount.transactionPermission === "full") return true;
  if (selectedAccount.transactionPermission === "disabled") return false;
  return value === "income";
};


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
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [recentCategoryIds, setRecentCategoryIds] = useState<string[]>([]);
  const [categoryId, setCategoryId] = useState(
    initialTransaction?.categoryId ?? "food"
  );
  const [categoryDetail, setCategoryDetail] = useState(
    initialTransaction?.categoryDetail ?? ""
  );
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryIcon, setNewCategoryIcon] = useState<CategoryIconName>("circle-ellipsis");
  const [newCategoryColor, setNewCategoryColor] = useState(categoryColorOptions[0]);
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryFormError, setCategoryFormError] = useState("");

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
  let cancelled = false;

  if (type === "transfer") {
    setRecentCategoryIds([]);
    return;
  }

  transactionRepository
    .getRecentCategoryIds(type)
    .then((ids) => {
      if (!cancelled) setRecentCategoryIds(ids);
    })
    .catch(() => {
      if (!cancelled) setRecentCategoryIds([]);
    });

  return () => {
    cancelled = true;
  };
}, [type]);

  useEffect(() => {
    void hydrateCategories().catch(() => {
      setErrors((previous) => ({
        ...previous,
        categoryId: "Unable to load categories. Please try again."
      }));
    });
  }, [hydrateCategories]);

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

const categories = useMemo(() => {
  const filtered = storedCategories.filter(
    (category) =>
      category.type === type &&
      !category.deletedAt &&
      (!category.isArchived || category.id === categoryId)
  );

  const recentOrder = new Map(
    recentCategoryIds.map((id, index) => [id, index])
  );

  return filtered.sort((a, b) => {
    const aRecent = recentOrder.has(a.id);
    const bRecent = recentOrder.has(b.id);

    if (aRecent !== bRecent) return aRecent ? -1 : 1;

    if (aRecent && bRecent) {
      return recentOrder.get(a.id)! - recentOrder.get(b.id)!;
    }

    const aDefault = defaultCategoryIds.has(a.id);
    const bDefault = defaultCategoryIds.has(b.id);

    if (aDefault !== bDefault) return aDefault ? 1 : -1;
    if (aDefault) return 0;

    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
}, [storedCategories, type, categoryId, recentCategoryIds]);

  const visibleCategories = useMemo(() => {
    if (showAllCategories) return categories;

    const visible = categories.slice(0, 9);
    const selected = categories.find((category) => category.id === categoryId);

    if (selected && !visible.some((category) => category.id === selected.id)) {
      visible.push(selected);
    }

    return visible;
  }, [categories, categoryId, showAllCategories]);

  const isOtherCategory =
    categoryId === "other_expense" || categoryId === "other_income";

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
    if (!typeAllowed(value)) return;
    setType(value);
    setCategoryId(value === "income" ? "salary" : "food");
    setCategoryDetail("");
    setShowAllCategories(false);
    clearError("categoryId");
    clearError("destinationAccountId");
  }

  function openCategoryModal() {
    setNewCategoryName("");
    setNewCategoryIcon("circle-ellipsis");
    setNewCategoryColor(categoryColorOptions[0]);
    setCategoryFormError("");
    setCategoryModalVisible(true);
  }

  async function handleCreateCategory() {
    const trimmedName = newCategoryName.trim();

    if (!trimmedName) {
      setCategoryFormError("Enter a category name.");
      return;
    }

    if (trimmedName.length > 30) {
      setCategoryFormError("Category name cannot exceed 30 characters.");
      return;
    }

    setCategorySaving(true);
    setCategoryFormError("");

    try {
      const created = await addCategory({
        name: trimmedName,
        icon: newCategoryIcon,
        color: newCategoryColor,
        type: type as "income" | "expense"
      });

      setCategoryId(created.id);
      setCategoryDetail("");
    setShowAllCategories(false);
      setCategoryModalVisible(false);
      clearError("categoryId");
    } catch (error) {
      setCategoryFormError(
        error instanceof Error ? error.message : "Unable to create category."
      );
    } finally {
      setCategorySaving(false);
    }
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
      categoryDetail: type !== "transfer" && isOtherCategory ? categoryDetail.trim() : undefined,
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
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      <AppText size={13} variant="semibold">Transaction type</AppText>
      <View style={styles.typeRow}>
        {(["expense", "income", "transfer"] as const).map((item) => {
          const selected = type === item;
          const allowed = typeAllowed(item);

          return (
            <Pressable
              key={item}
              disabled={!allowed}
              onPress={() => handleTypeChange(item)}
              style={[
                styles.typeButton,
                {
                  backgroundColor: selected ? colors.primary : colors.surface,
                  borderColor: selected ? colors.primary : colors.border
                  , opacity: allowed ? 1 : 0.4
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
          <View style={styles.categoryHeader}>
            <AppText size={13} variant="semibold">Category</AppText>
            <Pressable
              onPress={openCategoryModal}
              style={[styles.addCategoryButton, { borderColor: colors.primary }]}
              accessibilityRole="button"
              accessibilityLabel="Create category"
            >
              <Plus size={15} color={colors.primary} />
              <AppText size={12} color={colors.primary} variant="semibold">Add</AppText>
            </Pressable>
          </View>
          <View style={styles.chipGrid}>
            {visibleCategories.map((category) => {
              const selected = categoryId === category.id;
              const Icon = categoryIconOptions.find(
                (item) => item.name === category.icon
              )?.Icon ?? CircleEllipsis;

              return (
                <Pressable
                  key={category.id}
                  onPress={() => {
                    setCategoryId(category.id);
                    if (category.id !== "other_expense" && category.id !== "other_income") {
                      setCategoryDetail("");
    setShowAllCategories(false);
                    }
                    clearError("categoryId");
                  }}
                  style={[
                    styles.chip,
                    {
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                      flexBasis: "30%",
                      justifyContent: "center",
                      backgroundColor: selected ? colors.primarySoft : colors.surface,
                      borderColor: selected ? colors.primary : colors.border
                    }
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Icon size={14} color={selected ? colors.primary : category.color} />
                  <AppText
                    size={12}
                    color={selected ? colors.primary : colors.textSecondary}
                    variant="medium"
                  >
                    {category.name}
                  </AppText>
                  {category.isArchived && (
                    <AppText size={10} color={colors.textMuted}>Archived</AppText>
                  )}
                </Pressable>
              );
            })}
          </View>
          {categories.length > 9 && (
            <Pressable
              onPress={() => setShowAllCategories((value) => !value)}
              accessibilityRole="button"
              style={styles.moreCategoriesButton}
            >
              <AppText size={12} color={colors.primary} variant="semibold">
                {showAllCategories ? "Show less" : `More (${categories.length - 9})`}
              </AppText>
            </Pressable>
          )}
          <FieldError field="categoryId" />
          {isOtherCategory && (
            <View style={styles.field}>
              <AppText size={13} variant="semibold">Specify category</AppText>
              <TextInput
                value={categoryDetail}
                onChangeText={(value) => {
                  setCategoryDetail(value);
                  clearError("categoryDetail");
                }}
                placeholder="e.g. Personal care, Freelance..."
                placeholderTextColor={colors.textMuted}
                maxLength={100}
                style={[
                  inputStyle,
                  errors.categoryDetail && styles.inputError
                ]}
              />
              <FieldError field="categoryDetail" />
            </View>
          )}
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
          blurOnSubmit={false}
          scrollEnabled
          maxLength={500}
          style={[inputStyle, styles.textArea]}
        />
      </View>

      <FieldError field="submit" />
      {onCancel ? (
        <View style={styles.actionRow}>
          <AppButton
            title="Cancel"
            variant="outline"
            onPress={onCancel}
            disabled={isSubmitting}
            style={styles.actionButton}
          />
          <AppButton
            title={submitLabel}
            onPress={handleSubmit}
            loading={isSubmitting}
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
      <Modal
        visible={categoryModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!categorySaving) setCategoryModalVisible(false);
        }}
      >
        <View style={styles.categoryModalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (!categorySaving) setCategoryModalVisible(false);
            }}
          />
          <View style={[styles.categoryModalSheet, { backgroundColor: colors.surface }]}>
            <View style={styles.categoryModalHeader}>
              <AppText size={18} variant="bold">New category</AppText>
              <Pressable
                onPress={() => setCategoryModalVisible(false)}
                disabled={categorySaving}
                hitSlop={10}
              >
                <X size={21} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.categoryModalContent}
            >
              <AppText size={13} variant="semibold">Category name</AppText>
              <TextInput
                value={newCategoryName}
                onChangeText={(value) => {
                  setNewCategoryName(value);
                  setCategoryFormError("");
                }}
                placeholder="Enter category name"
                placeholderTextColor={colors.textMuted}
                maxLength={30}
                style={[
                  inputStyle,
                  styles.input,
                  categoryFormError && styles.inputError
                ]}
              />

              <AppText size={13} variant="semibold">Choose icon</AppText>
              <View style={styles.categoryIconGrid}>
                {categoryIconOptions.map(({ name, Icon }) => {
                  const selected = newCategoryIcon === name;
                  return (
                    <Pressable
                      key={name}
                      onPress={() => setNewCategoryIcon(name)}
                      style={[
                        styles.categoryIconOption,
                        { borderColor: selected ? colors.primary : colors.border },
                        selected && { backgroundColor: colors.primarySoft }
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Select ${name} icon`}
                    >
                      <Icon size={20} color={selected ? colors.primary : colors.textSecondary} />
                    </Pressable>
                  );
                })}
              </View>

              <AppText size={13} variant="semibold">Choose color</AppText>
              <View style={styles.categoryColorGrid}>
                {categoryColorOptions.map((color) => {
                  const selected = newCategoryColor === color;
                  return (
                    <Pressable
                      key={color}
                      onPress={() => setNewCategoryColor(color)}
                      style={[
                        styles.categoryColorOption,
                        { backgroundColor: color },
                        selected && styles.categoryColorSelected
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Select color ${color}`}
                    >
                      {selected && <Check size={16} color="#FFFFFF" />}
                    </Pressable>
                  );
                })}
              </View>

              {!!categoryFormError && (
                <AppText size={12} color={colors.expense}>
                  {categoryFormError}
                </AppText>
              )}

              <AppButton
                title="Create category"
                onPress={handleCreateCategory}
                loading={categorySaving}
                disabled={categorySaving}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
    </KeyboardAvoidingView>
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
  moreCategoriesButton: {
    alignSelf: "center",
    paddingVertical: 5
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  addCategoryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  categoryModalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.48)"
  },
  categoryModalSheet: {
    maxHeight: "88%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
    paddingBottom: 28
  },
  categoryModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 16
  },
  categoryModalContent: {
    gap: 13,
    paddingBottom: 8
  },
  categoryIconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9
  },
  categoryIconOption: {
    width: 43,
    height: 43,
    borderWidth: 1,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center"
  },
  categoryColorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    paddingVertical: 4
  },
  categoryColorOption: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent"
  },
  categoryColorSelected: {
    borderColor: "#FFFFFF",
    transform: [{ scale: 1.12 }]
  },
  textArea: {
    minHeight: 90,
    paddingTop: 12,
    textAlignVertical: "top"
  }
});
