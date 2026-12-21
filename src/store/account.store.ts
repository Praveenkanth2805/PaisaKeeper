import { create } from 'zustand';
import type { Account } from '@/types/account.types';
import { accountRepository } from '@/database/repositories/account.repository';
import { transactionRepository } from '@/database/repositories/transaction.repository';
import { initializeDatabase } from '@/database/bootstrap';

type NewAccountInput = {
  name: string;
  type: Account['type'];
  openingBalance: number;
  institution?: string | null;
  accountNumberLastFour?: string | null;
  color: string;
  icon: string;
  showOnHome?: boolean;
  showInAccountList?: boolean;
  showInTransactionHistory?: boolean;
  showInReports?: boolean;
  transactionPermission?: Account["transactionPermission"];
};

type AccountState = {
  accounts: Account[];
  isLoading: boolean;
  isHydrated: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  reload: () => Promise<void>;
  addAccount: (input: NewAccountInput) => Promise<void>;
  updateAccount: (id: string, updates: Partial<NewAccountInput>) => Promise<void>;
  archiveAccount: (id: string) => Promise<void>;
  refreshBalances: () => Promise<void>;
  restoreAccount: (id: string) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
};

let hydrationPromise: Promise<void> | null = null;

function createId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 3) | 8;
    return value.toString(16);
  });
}

function normalizeAccountName(name: string): string {
  return name.trim().toLocaleLowerCase();
}

export const useAccountStore = create<AccountState>((set, get) => ({
  accounts: [],
  isLoading: false,
  isHydrated: false,
  error: null,

  hydrate: async () => {
    if (get().isHydrated) return;
    if (hydrationPromise) return hydrationPromise;

    hydrationPromise = (async () => {
      set({ isLoading: true, error: null });

      try {
        await initializeDatabase();
        const accounts = await accountRepository.getAll(true);

        set({ accounts, isHydrated: true, isLoading: false });
        await get().refreshBalances();
      } catch (error) {
        set({
          isLoading: false,
          error: error instanceof Error ? error.message : 'Unable to load accounts',
        });
        throw error;
      } finally {
        hydrationPromise = null;
      }
    })();

    return hydrationPromise;
  },

  reload: async () => {
    await initializeDatabase();
    const accounts = await accountRepository.getAll(true);
    set({ accounts, error: null });
  },

  addAccount: async (input) => {
    await get().hydrate();

const name = input.name.trim();
if (!name) throw new Error('Account name is required');

const duplicate = get().accounts.some(
  (account) => normalizeAccountName(account.name) === normalizeAccountName(name)
);
if (duplicate) {
  throw new Error('An account with this name already exists.');
}

if (!Number.isSafeInteger(input.openingBalance)) {
  throw new Error('Opening balance must be an integer amount in paise');
}

    const now = new Date().toISOString();

    const account: Account = {
      id: createId(),
      name,
      type: input.type,
      openingBalance: input.openingBalance,
      currentBalance: input.openingBalance,
      institution: input.institution?.trim() || null,
      accountNumberLastFour: input.accountNumberLastFour?.trim() || null,
      color: input.color,
      icon: input.icon,
      isArchived: false,
      showOnHome: input.showOnHome ?? true,
      showInAccountList: input.showInAccountList ?? true,
      showInTransactionHistory: input.showInTransactionHistory ?? true,
      showInReports: input.showInReports ?? true,
      transactionPermission: input.transactionPermission ?? "full",
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      version: 1,
      syncStatus: 'pending',
    };

    await accountRepository.create(account);

    set((state) => ({
      accounts: [...state.accounts, account],
      error: null,
    }));
  },

  updateAccount: async (id, updates) => {
    await get().hydrate();

    const existing = get().accounts.find((account) => account.id === id);
    if (!existing) throw new Error('Account not found');
  const updatedName = updates.name?.trim() || existing.name;

const duplicate = get().accounts.some(
  (account) =>
    account.id !== id &&
    normalizeAccountName(account.name) === normalizeAccountName(updatedName)
);

if (duplicate) {
  throw new Error('An account with this name already exists.');
}


    const updated: Account = {
      ...existing,
      ...updates,
      name: updates.name?.trim() || existing.name,
      institution: updates.institution === undefined
        ? existing.institution
        : updates.institution?.trim() || null,
      accountNumberLastFour: updates.accountNumberLastFour === undefined
        ? existing.accountNumberLastFour
        : updates.accountNumberLastFour?.trim() || null,
      updatedAt: new Date().toISOString(),
      version: existing.version + 1,
      syncStatus: 'pending',
    };

    await accountRepository.update(updated);

    set((state) => ({
      accounts: state.accounts.map((account) =>
        account.id === id ? updated : account
      ),
      error: null,
    }));
  },

archiveAccount: async (id) => {
  await get().hydrate();
  await get().refreshBalances();

  const existing = get().accounts.find((account) => account.id === id);
  if (!existing) throw new Error("Account not found");
  if (existing.isArchived) throw new Error("Account is already archived");
  if (existing.currentBalance !== 0) {
    throw new Error("Only accounts with a zero balance can be archived. Transfer the remaining balance first.");
  }

  const updated: Account = {
    ...existing,
    isArchived: true,
    updatedAt: new Date().toISOString(),
    version: existing.version + 1,
    syncStatus: "pending",
  };

  await accountRepository.update(updated);

  set((state) => ({
    accounts: state.accounts.map((account) =>
      account.id === id ? updated : account
    ),
  }));
},

restoreAccount: async (id) => {
  await get().hydrate();

  const existing = get().accounts.find((account) => account.id === id);
  if (!existing) throw new Error("Account not found");
  if (!existing.isArchived) throw new Error("Account is not archived");

  const updated: Account = {
    ...existing,
    isArchived: false,
    updatedAt: new Date().toISOString(),
    version: existing.version + 1,
    syncStatus: "pending",
  };

  await accountRepository.update(updated);

  set((state) => ({
    accounts: state.accounts.map((account) =>
      account.id === id ? updated : account
    ),
  }));
},

deleteAccount: async (id) => {
  await get().hydrate();
  await get().refreshBalances();

  const existing = get().accounts.find((account) => account.id === id);
  if (!existing) throw new Error("Account not found");
  if (!existing.isArchived) throw new Error("Archive the account before deleting it");
  if (existing.currentBalance !== 0) {
    throw new Error("Only zero-balance accounts can be deleted.");
  }

  const hasTransactions = await accountRepository.hasTransactions(id);
  if (hasTransactions) {
    throw new Error("This account has transaction history. It cannot be permanently deleted. Keep it archived instead.");
  }

  const now = new Date().toISOString();
  await accountRepository.softDelete(id, now);

  set((state) => ({
    accounts: state.accounts.filter((account) => account.id !== id),
  }));
},

  refreshBalances: async () => {
    await initializeDatabase();

    const [accounts, transactions] = await Promise.all([
      accountRepository.getAll(true),
      transactionRepository.getAll(),
    ]);

    const updatedAccounts = await Promise.all(
      accounts.map(async (account) => {
        let balance = account.openingBalance;

        for (const transaction of transactions) {
          if (transaction.accountId === account.id) {
            if (transaction.type === 'income') balance += transaction.amount;
            if (transaction.type === 'expense') balance -= transaction.amount;
            if (transaction.type === 'transfer') balance -= transaction.amount;
          }

          if (
            transaction.type === 'transfer' &&
            transaction.destinationAccountId === account.id
          ) {
            balance += transaction.amount;
          }
        }

        if (balance === account.currentBalance) return account;

        const updated: Account = {
          ...account,
          currentBalance: balance,
          updatedAt: new Date().toISOString(),
          version: account.version + 1,
          syncStatus: 'pending',
        };

        await accountRepository.update(updated);
        return updated;
      })
    );

    set({ accounts: updatedAccounts });
  },
}));
