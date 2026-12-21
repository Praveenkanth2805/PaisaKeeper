
import { AppHeader } from "@/components/common/AppHeader";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useAccountStore } from "@/store/account.store";
import type { Account } from "@/types/account.types";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { MoreVertical, X, RotateCcw, Trash2 } from "lucide-react-native"; 
import { useTheme } from "@/hooks/useTheme";
import type { useThemeStore } from "@/store/theme.store";

const ACCOUNT_TYPES: { label: string; value: Account["type"]; color: string; icon: string }[] = [
  { label: "Cash", value: "cash", color: "#16A34A", icon: "wallet" },
  { label: "Bank", value: "bank", color: "#2563EB", icon: "landmark" },
  { label: "UPI", value: "upi", color: "#7C3AED", icon: "smartphone" },
  { label: "Wallet", value: "wallet", color: "#D97706", icon: "wallet" },
  { label: "Savings", value: "savings", color: "#0891B2", icon: "piggy-bank" },
  { label: "Credit", value: "credit", color: "#DC2626", icon: "credit-card" },
];

const formatMoney = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(paise / 100);

export default function AccountsScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const accounts = useAccountStore((state) => state.accounts);
  const isLoading = useAccountStore((state) => state.isLoading);
  const hydrate = useAccountStore((state) => state.hydrate);
  const addAccount = useAccountStore((state) => state.addAccount);
  const updateAccount = useAccountStore((state) => state.updateAccount);
  const archiveAccount = useAccountStore((state) => state.archiveAccount);
const restoreAccount = useAccountStore((state) => state.restoreAccount);
const deleteAccount = useAccountStore((state) => state.deleteAccount);
  const [showForm, setShowForm] = useState(false);
  const [selectedMenuAccount, setSelectedMenuAccount] = useState<Account | null>(null);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [balanceError, setBalanceError] = useState("");
  const [openingBalance, setOpeningBalance] = useState("0");
  const [institution, setInstitution] = useState("");
  const [lastFour, setLastFour] = useState("");
  const [selectedType, setSelectedType] = useState<Account["type"]>("cash");
  const [showOnHome, setShowOnHome] = useState(true);
  const [showInAccountList, setShowInAccountList] = useState(true);
  const [showInTransactionHistory, setShowInTransactionHistory] = useState(true);
  const [showInReports, setShowInReports] = useState(true);
  const [transactionPermission, setTransactionPermission] = useState<Account["transactionPermission"]>("full");
  const [saving, setSaving] = useState(false);
const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
const [confirmAction, setConfirmAction] = useState<"archive" | "delete" | null>(null);
const [processing, setProcessing] = useState(false);
  const [blockedArchiveName, setBlockedArchiveName] = useState<string | null>(null);

  useEffect(() => {
    hydrate().catch((error) => {
      Alert.alert("Database error", error instanceof Error ? error.message : "Unable to load accounts");
    });
  }, [hydrate]);

  const activeAccounts = accounts.filter((account) => !account.isArchived);
  const listedAccounts = activeAccounts.filter((account) => account.showInAccountList);
  const hiddenFromAccountList = activeAccounts.filter((account) => !account.showInAccountList);
  const archivedAccounts = accounts.filter((account) => account.isArchived);
  const totalBalance = activeAccounts.reduce(
    (total, account) => total + account.currentBalance,
    0
  );

const resetForm = () => {
  setName("");
  setNameError("");
  setBalanceError("");
  setOpeningBalance("0");
  setInstitution("");
  setLastFour("");
  setSelectedType("cash");
  setShowOnHome(true);
  setShowInAccountList(true);
  setShowInTransactionHistory(true);
  setShowInReports(true);
  setTransactionPermission("full");
  setEditingAccount(null);
};

const openEditAccount = (account: Account) => {
  setEditingAccount(account);
  setName(account.name);
  setInstitution(account.institution ?? "");
  setLastFour(account.accountNumberLastFour ?? "");
  setSelectedType(account.type);
  setShowOnHome(account.showOnHome);
  setShowInAccountList(account.showInAccountList);
  setShowInTransactionHistory(account.showInTransactionHistory);
  setShowInReports(account.showInReports);
  setTransactionPermission(account.transactionPermission);
  setOpeningBalance(String(account.openingBalance / 100));
  setShowForm(true);
};


  const closeForm = () => {
    if (saving) return;
    setShowForm(false);
  };

const handleAddAccount = async () => {
  const parsedBalance = Number(openingBalance);

  const trimmedName = name.trim();

if (!trimmedName) {
  setNameError("Account name is required.");
  return;
}

const duplicate = accounts.some(
  (account) =>
    account.id !== editingAccount?.id &&
    account.name.trim().toLowerCase() === trimmedName.toLowerCase()
);

if (duplicate) {
  setNameError("An account with this name already exists.");
  return;
}

setNameError("");

  if (!editingAccount) {
    const balanceValue = openingBalance.trim();

    if (!balanceValue) {
      setBalanceError("Opening balance is required.");
      return;
    }

    if (!/^-?\d+(\.\d{1,2})?$/.test(balanceValue)) {
      setBalanceError("Enter a valid amount with up to 2 decimal places.");
      return;
    }

    if (!Number.isFinite(parsedBalance) || parsedBalance < 0) {
      setBalanceError("Opening balance cannot be negative.");
      return;
    }

    const balanceInPaise = Math.round(parsedBalance * 100);

    if (!Number.isSafeInteger(balanceInPaise)) {
      setBalanceError("The amount is too large.");
      return;
    }
  }

  setBalanceError("");
  const balanceInPaise = Math.round(parsedBalance * 100);
  const typeConfig = ACCOUNT_TYPES.find((item) => item.value === selectedType)!;
  setSaving(true);
  try {
    if (editingAccount) {
      await updateAccount(editingAccount.id, {
        name: name.trim(),
        type: selectedType,
        institution: institution.trim() || null,
        accountNumberLastFour: lastFour.trim() || null,
        color: typeConfig.color,
        icon: typeConfig.icon,
        showOnHome,
        showInAccountList,
        showInTransactionHistory,
        showInReports,
        transactionPermission,
      });
    } else {
      await addAccount({
        name: name.trim(),
        type: selectedType,
        openingBalance: balanceInPaise,
        institution: institution.trim() || null,
        accountNumberLastFour: lastFour.trim() || null,
        color: typeConfig.color,
        icon: typeConfig.icon,
      });
    }
    resetForm();
    setShowForm(false);
  } catch (error) {
    Alert.alert("Unable to save", error instanceof Error ? error.message : "Please try again.");
  } finally {
    setSaving(false);
  }
};

const confirmArchive = (account: Account) => {
  if (account.currentBalance !== 0) {
    setBlockedArchiveName(account.name);
    return;
  }
  setSelectedAccount(account);
  setConfirmAction("archive");
};

const confirmDelete = (account: Account) => {
  setSelectedAccount(account);
  setConfirmAction("delete");
};

const closeConfirmation = () => {
  if (processing) return;
  setSelectedAccount(null);
  setConfirmAction(null);
};

const handleConfirmAction = async () => {
  if (!selectedAccount || !confirmAction || processing) return;

  setProcessing(true);
  try {
    if (confirmAction === "archive") {
      await archiveAccount(selectedAccount.id);
    } else {
      await deleteAccount(selectedAccount.id);
    }

    setSelectedAccount(null);
    setConfirmAction(null);
  } catch (error) {
    Alert.alert(
      confirmAction === "archive" ? "Unable to archive" : "Unable to delete",
      error instanceof Error ? error.message : "Please try again."
    );
  } finally {
    setProcessing(false);
  }
};

const handleRestore = async (account: Account) => {
  try {
    await restoreAccount(account.id);
  } catch (error) {
    Alert.alert(
      "Unable to restore",
      error instanceof Error ? error.message : "Please try again."
    );
  }
};

  if (isLoading && !accounts.length) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <AppHeader title="Accounts" subtitle="Manage where your money lives." showBack />

        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>TOTAL ACCOUNT BALANCE</Text>
          <Text style={styles.totalAmount}>{formatMoney(totalBalance)}</Text>
          <Text style={styles.totalHint}>{activeAccounts.length} active accounts</Text>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Your accounts</Text>
            <Text style={styles.sectionSubtitle}>Manage your money sources</Text>
          </View>
          <Pressable
            style={styles.addButton}
            onPress={() => setShowForm(true)}
          >
            <Text style={styles.addButtonText}>+ Add</Text>
          </Pressable>
        </View>

        {listedAccounts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No accounts yet</Text>
            <Text style={styles.emptyText}>
              Add an account to start tracking your money.
            </Text>
          </View>
        ) : (
          listedAccounts.map((account) => (
            <View key={account.id} style={styles.accountCard}>
              <View style={[styles.accountIcon, { backgroundColor: `${account.color}18` }]}>
                <View style={[styles.iconDot, { backgroundColor: account.color }]} />
              </View>
              <View style={styles.accountInfo}>
                <Text style={styles.accountName}>{account.name}</Text>
                <Text style={styles.accountMeta}>
                  {ACCOUNT_TYPES.find((type) => type.value === account.type)?.label ?? account.type}
                  {account.institution ? ` · ${account.institution}` : ""}
                  {account.accountNumberLastFour ? ` · •••• ${account.accountNumberLastFour}` : ""}
                </Text>
                <Text style={styles.accountBalance}>{formatMoney(account.currentBalance)}</Text>
                <Text style={styles.accountMeta}>{account.showOnHome ? "Shown on Home" : "Hidden from Home"} · {account.transactionPermission === "full" ? "Full access" : account.transactionPermission === "income_only" ? "Income only" : "Transactions disabled"}</Text>
              </View>
              <Pressable
                onPress={() => setSelectedMenuAccount(account)}
                hitSlop={10}
                style={styles.moreButton}
              >
                <MoreVertical size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
          ))
        )}

        {hiddenFromAccountList.length > 0 && (
          <View style={styles.archivedSection}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Hidden from account list</Text>
                <Text style={styles.sectionSubtitle}>Edit an account to show it again</Text>
              </View>
            </View>
            {hiddenFromAccountList.map((account) => (
              <Pressable key={account.id} style={styles.accountCard} onPress={() => openEditAccount(account)}>
                <View style={[styles.accountIcon, { backgroundColor: `${account.color}18` }]}>
                  <View style={[styles.iconDot, { backgroundColor: account.color }]} />
                </View>
                <View style={styles.accountInfo}>
                  <Text style={styles.accountName}>{account.name}</Text>
                  <Text style={styles.accountMeta}>Hidden from account list · Tap to edit</Text>
                  <Text style={styles.accountBalance}>{formatMoney(account.currentBalance)}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}
        
        {archivedAccounts.length > 0 && (
  <View style={styles.archivedSection}>
    <View style={styles.sectionHeader}>
      <View>
        <Text style={styles.sectionTitle}>Archived accounts</Text>
        <Text style={styles.sectionSubtitle}>
          {archivedAccounts.length} archived accounts
        </Text>
      </View>
    </View>

    {archivedAccounts.map((account) => (
      <View key={account.id} style={styles.accountCard}>
        <View style={[styles.accountIcon, { backgroundColor: `${account.color}18` }]}>
          <View style={[styles.iconDot, { backgroundColor: account.color }]} />
        </View>

        <View style={styles.accountInfo}>
          <Text style={styles.accountName}>{account.name}</Text>
          <Text style={styles.accountMeta}>
            {ACCOUNT_TYPES.find((type) => type.value === account.type)?.label ?? account.type}
            {account.institution ? ` · ${account.institution}` : ""}
          </Text>
          <Text style={styles.accountBalance}>
            {formatMoney(account.currentBalance)}
          </Text>
        </View>

        <View style={styles.archivedActions}>
          <Pressable
            style={styles.restoreButton}
            onPress={() => handleRestore(account)}
          >
            <RotateCcw size={13} color={colors.primary} />
            <Text style={styles.restoreButtonText}>Restore</Text>
          </Pressable>

          <Pressable
            style={styles.deleteButton}
            onPress={() => confirmDelete(account)}
          >
            <Trash2 size={13} color={colors.expense} />
            <Text style={styles.deleteButtonText}>Delete</Text>
          </Pressable>
        </View>
      </View>
    ))}
  </View>
)}

      </ScrollView>

      <Modal
        visible={showForm}
        transparent
        animationType="slide"
        onRequestClose={closeForm}
        statusBarTranslucent
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={closeForm}
          />

          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}> {editingAccount ? "Edit account" : "New account"}</Text>
                <Text style={styles.modalSubtitle}>{editingAccount ? "Update your account details" : "Add a place to manage your money"}</Text>
              </View>
              <Pressable
                style={styles.closeButton}
                onPress={closeForm}
                disabled={saving}
                hitSlop={8}
              >
                <X size={18} color="#64748B" />
              </Pressable>
            </View>

            <ScrollView
              style={styles.formScroll}
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.fieldLabel}>Account type</Text>
              <View style={styles.typeGrid}>
                {ACCOUNT_TYPES.map((type) => (
                  <Pressable
                    key={type.value}
                    onPress={() => setSelectedType(type.value)}
                    style={[
                      styles.typeButton,
                      selectedType === type.value && styles.typeButtonActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeButtonText,
                        selectedType === type.value && styles.typeButtonTextActive,
                      ]}
                    >
                      {type.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

<Text style={styles.fieldLabel}>Account name</Text>
<TextInput
  value={name}
  onChangeText={(value) => {
    setName(value);
    setNameError("");
  }}
  placeholder="e.g. Personal Savings"
  placeholderTextColor={colors.textMuted}
  style={[styles.input, nameError ? styles.inputError : null]}
  maxLength={40}
/>
{nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}

{!editingAccount && (
  <>
    <Text style={styles.fieldLabel}>Opening balance (₹)</Text>
    <TextInput
      value={openingBalance}
      onChangeText={(value) => { const cleaned = value.replace(/[^\d.]/g, ""); const firstDot = cleaned.indexOf("."); const normalized = firstDot === -1 ? cleaned : cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, ""); setOpeningBalance(normalized); setBalanceError(""); }}
      onBlur={() => { const value = openingBalance.trim(); if (value && /^\d+(\.\d*)?$/.test(value)) setOpeningBalance(Number(value).toFixed(2)); }}
      placeholder="0.00"
      placeholderTextColor={colors.textMuted}
      keyboardType="decimal-pad"
      style={[styles.input, balanceError ? styles.inputError : null]}
    />
    {balanceError ? <Text style={styles.errorText}>{balanceError}</Text> : null}
  </>
)}

              <Text style={styles.fieldLabel}>Bank / Institution (optional)</Text>
              <TextInput
                value={institution}
                onChangeText={setInstitution}
                placeholder="e.g. SBI"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                maxLength={50}
              />

              <Text style={styles.fieldLabel}>Last 4 digits (optional)</Text>
              <TextInput
                value={lastFour}
                onChangeText={(value) => setLastFour(value.replace(/\D/g, "").slice(0, 4))}
                placeholder="1234"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                maxLength={4}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Show in Home Page</Text>
              <View style={styles.typeGrid}>
                {([true, false] as const).map((value) => <Pressable key={String(value)} onPress={() => setShowOnHome(value)} style={[styles.typeButton, showOnHome === value && styles.typeButtonActive]}><Text style={[styles.typeButtonText, showOnHome === value && styles.typeButtonTextActive]}>{value ? "On" : "Off"}</Text></Pressable>)}
              </View>

              {([
                { label: "Show in Account List", value: showInAccountList, set: setShowInAccountList },
                { label: "Show in Transaction History", value: showInTransactionHistory, set: setShowInTransactionHistory },
                { label: "Show in Reports", value: showInReports, set: setShowInReports },
              ] as const).map((setting) => (
                <View key={setting.label}>
                  <Text style={styles.fieldLabel}>{setting.label}</Text>
                  <View style={styles.typeGrid}>
                    {([true, false] as const).map((value) => (
                      <Pressable key={String(value)} onPress={() => setting.set(value)} style={[styles.typeButton, setting.value === value && styles.typeButtonActive]}>
                        <Text style={[styles.typeButtonText, setting.value === value && styles.typeButtonTextActive]}>{value ? "On" : "Off"}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))}

              <Text style={styles.fieldLabel}>Transaction permissions</Text>
              <View style={styles.typeGrid}>
                {([{ value: "full", label: "Full access" }, { value: "income_only", label: "Income only" }, { value: "disabled", label: "Disabled" }] as const).map((option) => <Pressable key={option.value} onPress={() => setTransactionPermission(option.value)} style={[styles.typeButton, transactionPermission === option.value && styles.typeButtonActive]}><Text style={[styles.typeButtonText, transactionPermission === option.value && styles.typeButtonTextActive]}>{option.label}</Text></Pressable>)}
              </View>

              <Pressable
                style={[styles.saveButton, saving && styles.disabledButton]}
                onPress={handleAddAccount}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>{editingAccount ? "Save changes" : "Save account"}</Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ConfirmModal
  visible={!!selectedAccount && !!confirmAction}
  title={
    confirmAction === "archive"
      ? "Archive account?"
      : "Delete account?"
  }
  message={
    confirmAction === "archive"
      ? `Are you sure you want to archive "${selectedAccount?.name}"? You can restore it anytime.`
      : `Are you sure you want to delete "${selectedAccount?.name}"? Accounts with transaction history cannot be deleted.`
  }
  confirmText={confirmAction === "archive" ? "Archive" : "Delete"}
  variant={confirmAction === "archive" ? "warning" : "danger"}
  icon={confirmAction === "archive" ? "warning" : "trash"}
  loading={processing}
  onConfirm={handleConfirmAction}
  onCancel={closeConfirmation}
/>

<ConfirmModal
  visible={blockedArchiveName !== null}
  title="Cannot archive account"
  message="Transfer the remaining balance first. Only zero-balance accounts can be archived."
  confirmText="Got it"
  showCancel={false}
  confirmButtonVariant="primary"
  variant="warning"
  icon="warning"
  onConfirm={() => setBlockedArchiveName(null)}
  onCancel={() => setBlockedArchiveName(null)}
/>

<Modal
  visible={!!selectedMenuAccount}
  transparent
  animationType="slide"
  onRequestClose={() => setSelectedMenuAccount(null)}
  statusBarTranslucent
>
  <View style={styles.menuOverlay}>
    <Pressable
      style={styles.menuBackdrop}
      onPress={() => setSelectedMenuAccount(null)}
    />
    <View style={styles.menuCard}>
      <Text style={styles.menuTitle}>{selectedMenuAccount?.name}</Text>
      <Pressable
        style={styles.menuAction}
        onPress={() => {
          const account = selectedMenuAccount;
          setSelectedMenuAccount(null);
          if (account) openEditAccount(account);
        }}
      >
        <Text style={styles.menuActionText}>Edit account</Text>
      </Pressable>
      <Pressable
        style={styles.menuAction}
        onPress={() => {
          const account = selectedMenuAccount;
          setSelectedMenuAccount(null);
          if (account) confirmArchive(account);
        }}
      >
        <Text style={styles.menuDangerText}>Archive account</Text>
      </Pressable>
      <Pressable
        style={styles.menuCancel}
        onPress={() => setSelectedMenuAccount(null)}
      >
        <Text style={styles.menuCancelText}>Cancel</Text>
      </Pressable>
    </View>
  </View>
</Modal>

    </>
  );
}


const createStyles = (colors: ReturnType<typeof useThemeStore.getState>["colors"]) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingTop: 56, paddingBottom: 40 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  totalCard: { backgroundColor: "#14213D", borderRadius: 22, padding: 22, marginBottom: 28 },
  totalLabel: { color: "#B8C5DC", fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  totalAmount: { color: "#FFFFFF", fontSize: 30, fontWeight: "800", marginTop: 10 },
  totalHint: { color: "#B8C5DC", fontSize: 12, marginTop: 8 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: "800" },
  sectionSubtitle: { color: colors.textSecondary, fontSize: 12, marginTop: 4 },
  addButton: { backgroundColor: colors.primarySoft, paddingHorizontal: 15, paddingVertical: 9, borderRadius: 12 },
  addButtonText: { color: colors.primary, fontSize: 13, fontWeight: "700" },
  emptyCard: { backgroundColor: colors.surface, borderRadius: 18, padding: 24, alignItems: "center" },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
  emptyText: { color: colors.textSecondary, fontSize: 13, marginTop: 6, textAlign: "center" },
  accountCard: { backgroundColor: colors.surface, borderRadius: 18, padding: 16, marginBottom: 12, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: colors.border },
  accountIcon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  iconDot: { width: 13, height: 13, borderRadius: 7 },
  accountInfo: { flex: 1, marginLeft: 13 },
  accountName: { color: colors.text, fontSize: 14, fontWeight: "700" },
  accountMeta: { color: colors.textSecondary, fontSize: 11, marginTop: 4 },
  accountBalance: { color: colors.text, fontSize: 15, fontWeight: "800", marginTop: 7 },
  moreButton: { paddingHorizontal: 8, paddingVertical: 10 },
  moreButtonText: { color: colors.textSecondary, fontSize: 17, fontWeight: "800" },
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  modalCard: { backgroundColor: colors.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingTop: 12, paddingHorizontal: 20, paddingBottom: Platform.OS === "ios" ? 30 : 12, maxHeight: "90%", flexShrink: 1 },
  modalHandle: { width: 42, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: "center", marginBottom: 18 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  modalTitle: { color: colors.text, fontSize: 20, fontWeight: "800" },
  modalSubtitle: { color: colors.textSecondary, fontSize: 12, marginTop: 4 },
  closeButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center" },
  closeButtonText: { color: colors.textSecondary, fontSize: 15, fontWeight: "700" },
  formScroll: { flexGrow: 0, flexShrink: 1 },
  formContent: { paddingBottom: 12 },
  fieldLabel: { color: colors.text, fontSize: 12, fontWeight: "700", marginBottom: 7, marginTop: 12 },
  typeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  typeButton: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 },
  typeButtonActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  typeButtonText: { color: colors.textSecondary, fontSize: 12, fontWeight: "600" },
  typeButtonTextActive: { color: colors.primary, fontSize: 12, fontWeight: "600" },
  input: { backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 12, color: colors.text, fontSize: 14 },
  inputError: { borderColor: colors.expense },
  errorText: { color: colors.expense, fontSize: 12, marginTop: -4 },
  saveButton: { backgroundColor: colors.primary, borderRadius: 13, alignItems: "center", justifyContent: "center", paddingVertical: 14, marginTop: 20 },
  disabledButton: { opacity: 0.6 },
  saveButtonText: { color: colors.white, fontSize: 14, fontWeight: "700" },
  archivedSection: { marginTop: 28, marginBottom: 20 },
  archivedActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  restoreButton: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.primarySoft, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9 },
  restoreButtonText: { color: colors.primary, fontSize: 11, fontWeight: "700" },
  deleteButton: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.expenseSoft, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9 },
  deleteButtonText: { color: colors.expense, fontSize: 11, fontWeight: "700" },
  menuOverlay: { flex: 1, justifyContent: "flex-end" },
  menuBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  menuCard: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: Platform.OS === "ios" ? 32 : 24 },
  menuTitle: { color: colors.text, fontSize: 16, fontWeight: "700", marginBottom: 12 },
  menuAction: { paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colors.border },
  menuActionText: { color: colors.text, fontSize: 14, fontWeight: "600" },
  menuDangerText: { color: colors.expense, fontSize: 14, fontWeight: "600" },
  menuCancel: { marginTop: 12, paddingVertical: 14, alignItems: "center", backgroundColor: colors.surfaceSecondary, borderRadius: 12 },
  menuCancelText: { color: colors.textSecondary, fontSize: 14, fontWeight: "600" },
});
