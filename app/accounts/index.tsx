import { ScreenBackButton } from "@/components/common/ScreenBackButton";
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAccountStore } from '@/store/account.store';
import type { Account } from '@/types/account.types';

const ACCOUNT_TYPES: { label: string; value: Account['type']; color: string; icon: string }[] = [
  { label: 'Cash', value: 'cash', color: '#16A34A', icon: 'wallet' },
  { label: 'Bank', value: 'bank', color: '#2563EB', icon: 'landmark' },
  { label: 'UPI', value: 'upi', color: '#7C3AED', icon: 'smartphone' },
  { label: 'Wallet', value: 'wallet', color: '#D97706', icon: 'wallet' },
  { label: 'Savings', value: 'savings', color: '#0891B2', icon: 'piggy-bank' },
  { label: 'Credit', value: 'credit', color: '#DC2626', icon: 'credit-card' },
];

const formatMoney = (paise: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(paise / 100);

export default function AccountsScreen() {
  const accounts = useAccountStore((state) => state.accounts);
  const isLoading = useAccountStore((state) => state.isLoading);
  const hydrate = useAccountStore((state) => state.hydrate);
  const addAccount = useAccountStore((state) => state.addAccount);
  const archiveAccount = useAccountStore((state) => state.archiveAccount);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [institution, setInstitution] = useState('');
  const [lastFour, setLastFour] = useState('');
  const [selectedType, setSelectedType] = useState<Account['type']>('cash');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    hydrate().catch((error) => {
      Alert.alert('Database error', error instanceof Error ? error.message : 'Unable to load accounts');
    });
  }, [hydrate]);

  const activeAccounts = accounts.filter((account) => !account.isArchived);
  const totalBalance = activeAccounts.reduce(
    (total, account) => total + account.currentBalance,
    0
  );

  const handleAddAccount = async () => {
    const parsedBalance = Number(openingBalance);

    if (!name.trim()) {
      Alert.alert('Missing name', 'Enter an account name.');
      return;
    }

    if (!Number.isFinite(parsedBalance) || parsedBalance < 0) {
      Alert.alert('Invalid balance', 'Enter a valid opening balance.');
      return;
    }

    const balanceInPaise = Math.round(parsedBalance * 100);

    if (!Number.isSafeInteger(balanceInPaise)) {
      Alert.alert('Invalid balance', 'The amount is too large.');
      return;
    }

    const typeConfig = ACCOUNT_TYPES.find((item) => item.value === selectedType)!;

    setSaving(true);

    try {
      await addAccount({
        name: name.trim(),
        type: selectedType,
        openingBalance: balanceInPaise,
        institution: institution.trim() || null,
        accountNumberLastFour: lastFour.trim() || null,
        color: typeConfig.color,
        icon: typeConfig.icon,
      });

      setName('');
      setOpeningBalance('0');
      setInstitution('');
      setLastFour('');
      setSelectedType('cash');
      setShowForm(false);
    } catch (error) {
      Alert.alert('Unable to save', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const confirmArchive = (account: Account) => {
    Alert.alert(
      'Archive account',
      `Do you want to archive "${account.name}"? Its transactions will remain saved.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Archive',
          style: 'destructive',
          onPress: () => {
            archiveAccount(account.id).catch((error) => {
              Alert.alert('Unable to archive', error instanceof Error ? error.message : 'Please try again.');
            });
          },
        },
      ]
    );
  };

  if (isLoading && !accounts.length) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ScreenBackButton />
  <View style={styles.header}>
        <Text style={styles.eyebrow}>YOUR FINANCES</Text>
        <Text style={styles.heading}>Accounts</Text>
        <Text style={styles.subtitle}>Manage where your money lives.</Text>
      </View>

      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>TOTAL ACCOUNT BALANCE</Text>
        <Text style={styles.totalAmount}>{formatMoney(totalBalance)}</Text>
        <Text style={styles.totalHint}>{activeAccounts.length} active accounts</Text>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Your accounts</Text>
        <Pressable
          style={styles.addButton}
          onPress={() => setShowForm((current) => !current)}
        >
          <Text style={styles.addButtonText}>{showForm ? 'Close' : '+ Add'}</Text>
        </Pressable>
      </View>

      {showForm && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>New account</Text>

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
            onChangeText={setName}
            placeholder="e.g. Personal Savings"
            placeholderTextColor="#94A3B8"
            style={styles.input}
            maxLength={40}
          />

          <Text style={styles.fieldLabel}>Opening balance (â‚¹)</Text>
          <TextInput
            value={openingBalance}
            onChangeText={setOpeningBalance}
            placeholder="0.00"
            placeholderTextColor="#94A3B8"
            keyboardType="decimal-pad"
            style={styles.input}
          />

          <Text style={styles.fieldLabel}>Bank / Institution (optional)</Text>
          <TextInput
            value={institution}
            onChangeText={setInstitution}
            placeholder="e.g. SBI"
            placeholderTextColor="#94A3B8"
            style={styles.input}
            maxLength={50}
          />

          <Text style={styles.fieldLabel}>Last 4 digits (optional)</Text>
          <TextInput
            value={lastFour}
            onChangeText={(value) => setLastFour(value.replace(/\D/g, '').slice(0, 4))}
            placeholder="1234"
            placeholderTextColor="#94A3B8"
            keyboardType="number-pad"
            maxLength={4}
            style={styles.input}
          />

          <Pressable
            style={[styles.saveButton, saving && styles.disabledButton]}
            onPress={handleAddAccount}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>Save account</Text>
            )}
          </Pressable>
        </View>
      )}

      {activeAccounts.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No accounts yet</Text>
          <Text style={styles.emptyText}>Add an account to start tracking your money.</Text>
        </View>
      ) : (
        activeAccounts.map((account) => (
          <View key={account.id} style={styles.accountCard}>
            <View style={[styles.accountIcon, { backgroundColor: `${account.color}18` }]}>
              <View style={[styles.iconDot, { backgroundColor: account.color }]} />
            </View>
            <View style={styles.accountInfo}>
              <Text style={styles.accountName}>{account.name}</Text>
              <Text style={styles.accountMeta}>
                {ACCOUNT_TYPES.find((type) => type.value === account.type)?.label ?? account.type}
                {account.institution ? ` Â· ${account.institution}` : ''}
                {account.accountNumberLastFour ? ` Â· â€¢â€¢â€¢â€¢ ${account.accountNumberLastFour}` : ''}
              </Text>
              <Text style={styles.accountBalance}>{formatMoney(account.currentBalance)}</Text>
            </View>
            <Pressable
              onPress={() => confirmArchive(account)}
              hitSlop={10}
              style={styles.moreButton}
            >
              <Text style={styles.moreButtonText}>â€¢â€¢â€¢</Text>
            </Pressable>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5F7FB' },
  content: { padding: 20, paddingTop: 56, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F7FB' },
  header: { marginBottom: 22 },
  eyebrow: { color: '#64748B', fontSize: 11, fontWeight: '700', letterSpacing: 1.5 },
  heading: { color: '#0F172A', fontSize: 30, fontWeight: '800', marginTop: 5 },
  subtitle: { color: '#64748B', fontSize: 14, marginTop: 5 },
  totalCard: { backgroundColor: '#14213D', borderRadius: 22, padding: 22, marginBottom: 28 },
  totalLabel: { color: '#B8C5DC', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  totalAmount: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', marginTop: 10 },
  totalHint: { color: '#B8C5DC', fontSize: 12, marginTop: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  sectionTitle: { color: '#0F172A', fontSize: 18, fontWeight: '800' },
  addButton: { backgroundColor: '#E7EEFF', paddingHorizontal: 15, paddingVertical: 9, borderRadius: 12 },
  addButtonText: { color: '#2456C5', fontSize: 13, fontWeight: '700' },
  formCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18, marginBottom: 18, borderWidth: 1, borderColor: '#E8EDF5' },
  formTitle: { color: '#0F172A', fontSize: 17, fontWeight: '800', marginBottom: 16 },
  fieldLabel: { color: '#334155', fontSize: 12, fontWeight: '700', marginBottom: 7, marginTop: 12 },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeButton: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 },
  typeButtonActive: { backgroundColor: '#E7EEFF', borderColor: '#2563EB' },
  typeButtonText: { color: '#64748B', fontSize: 12, fontWeight: '600' },
  typeButtonTextActive: { color: '#2456C5' },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, paddingHorizontal: 13, paddingVertical: 12, color: '#0F172A', fontSize: 14 },
  saveButton: { backgroundColor: '#2456C5', borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, marginTop: 20 },
  disabledButton: { opacity: 0.6 },
  saveButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 24, alignItems: 'center' },
  emptyTitle: { color: '#0F172A', fontSize: 16, fontWeight: '700' },
  emptyText: { color: '#64748B', fontSize: 13, marginTop: 6, textAlign: 'center' },
  accountCard: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#EDF1F7' },
  accountIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  iconDot: { width: 13, height: 13, borderRadius: 7 },
  accountInfo: { flex: 1, marginLeft: 13 },
  accountName: { color: '#0F172A', fontSize: 14, fontWeight: '700' },
  accountMeta: { color: '#64748B', fontSize: 11, marginTop: 4 },
  accountBalance: { color: '#0F172A', fontSize: 15, fontWeight: '800', marginTop: 7 },
  moreButton: { paddingHorizontal: 8, paddingVertical: 10 },
  moreButtonText: { color: '#64748B', fontSize: 17, fontWeight: '800' },
});