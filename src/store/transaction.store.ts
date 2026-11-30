
import { create } from 'zustand';
import type {
  Transaction,
  CreateTransactionInput,
} from '@/types/transaction.types';
import { transactionSchema } from '@/utils/validation';
import { transactionRepository } from '@/database/repositories/transaction.repository';
import { initializeDatabase } from '@/database/bootstrap';
import { useAccountStore } from '@/store/account.store';
import { evaluateBudgetAlerts } from '@/features/notifications/budget-alert.service';

async function runBudgetAlertEvaluation(): Promise<void> {
  try {
    await evaluateBudgetAlerts();
  } catch {
    // Notification failures must not interrupt transaction operations.
  }
}

interface TransactionState {
  transactions: Transaction[];
  isLoading: boolean;
  isHydrated: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  addTransaction: (input: CreateTransactionInput) => Promise<Transaction>;
  updateTransaction: (
    id: string,
    input: Partial<CreateTransactionInput>
  ) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  getTransaction: (id: string) => Transaction | undefined;
  replaceTransactions: (transactions: Transaction[]) => void;
  clearError: () => void;
}

let hydrationPromise: Promise<void> | null = null;

function createId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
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
        const transactions = await transactionRepository.getAll();

        set({
          transactions,
          isLoading: false,
          isHydrated: true,
          error: null,
        });
      } catch (error) {
        set({
          isLoading: false,
          error: error instanceof Error
            ? error.message
            : 'Unable to load transactions',
        });
        throw error;
      } finally {
        hydrationPromise = null;
      }
    })();

    return hydrationPromise;
  },

  addTransaction: async (input) => {
    await get().hydrate();

    const validated = transactionSchema.parse(input);
    const now = new Date().toISOString();

    const transaction: Transaction = {
      id: createId(),
      type: validated.type,
      amount: validated.amount,
      title: validated.title,
      description: validated.description ?? null,
      categoryId: validated.categoryId ?? null,
      accountId: validated.accountId,
      destinationAccountId: validated.destinationAccountId ?? null,
      paymentMethod: validated.paymentMethod,
      transactionDate: validated.transactionDate,
      receiptUri: null,
      isRecurring: false,
      recurringRuleId: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      version: 1,
      syncStatus: 'pending',
    };

    await transactionRepository.create(transaction);
    await useAccountStore.getState().refreshBalances();

    set((state) => ({
      transactions: [transaction, ...state.transactions],
      error: null,
    }));
    await runBudgetAlertEvaluation();

    return transaction;
  },

  updateTransaction: async (id, input) => {
    await get().hydrate();

    const existing = get().transactions.find(
      (transaction) => transaction.id === id && !transaction.deletedAt
    );

    if (!existing) {
      throw new Error('Transaction not found.');
    }

    const nextType = input.type ?? existing.type;

    const updatedInput = {
      type: nextType,
      amount: input.amount ?? existing.amount,
      title: input.title ?? existing.title,
      description:
        input.description !== undefined
          ? input.description
          : existing.description ?? undefined,
      categoryId:
        nextType === 'transfer'
          ? undefined
          : input.categoryId !== undefined
            ? input.categoryId
            : existing.categoryId ?? undefined,
      accountId: input.accountId ?? existing.accountId,
      destinationAccountId:
        nextType === 'transfer'
          ? input.destinationAccountId !== undefined
            ? input.destinationAccountId
            : existing.destinationAccountId ?? undefined
          : undefined,
      paymentMethod: input.paymentMethod ?? existing.paymentMethod,
      transactionDate: input.transactionDate ?? existing.transactionDate,
    };

    const validated = transactionSchema.parse(updatedInput);

    const updated: Transaction = {
      ...existing,
      ...validated,
      description: validated.description ?? null,
      categoryId: validated.categoryId ?? null,
      destinationAccountId: validated.destinationAccountId ?? null,
      updatedAt: new Date().toISOString(),
      version: existing.version + 1,
      syncStatus: 'pending',
    };

    await transactionRepository.update(updated);
    await useAccountStore.getState().refreshBalances();

    set((state) => ({
      transactions: state.transactions.map((transaction) =>
        transaction.id === id ? updated : transaction
      ),
      error: null,
    }));
    await runBudgetAlertEvaluation();
  },

  deleteTransaction: async (id) => {
    await get().hydrate();

    const existing = get().transactions.find(
      (transaction) => transaction.id === id && !transaction.deletedAt
    );

    if (!existing) {
      throw new Error('Transaction not found.');
    }

    const now = new Date().toISOString();

    await transactionRepository.softDelete(id, now);
    await useAccountStore.getState().refreshBalances();

    set((state) => ({
      transactions: state.transactions.filter(
        (transaction) => transaction.id !== id
      ),
      error: null,
    }));
    await runBudgetAlertEvaluation();
  },

  getTransaction: (id) =>
    get().transactions.find(
      (transaction) => transaction.id === id && !transaction.deletedAt
    ),

  replaceTransactions: (transactions) => set({ transactions }),

  clearError: () => set({ error: null }),
}));
