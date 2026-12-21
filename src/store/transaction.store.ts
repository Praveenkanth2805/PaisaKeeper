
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
import { categoryRepository } from "@/database/repositories/category.repository";
import { accountRepository } from "@/database/repositories/account.repository";

async function enforceAccountPermissions(input: CreateTransactionInput): Promise<void> {
  const source = await accountRepository.getById(input.accountId);
  if (!source || source.isArchived) throw new Error("Select an active account.");
  if (source.transactionPermission === "disabled") throw new Error(`${source.name} does not allow new transactions.`);
  if (input.type === "expense" && source.transactionPermission === "income_only") {
    throw new Error(`${source.name} allows income transactions only.`);
  }
  if (input.type === "transfer") {
    if (source.transactionPermission !== "full") throw new Error(`${source.name} does not allow transfers.`);
    const destination = input.destinationAccountId ? await accountRepository.getById(input.destinationAccountId) : null;
    if (!destination || destination.isArchived || destination.transactionPermission !== "full") {
      throw new Error("Both accounts must allow transfers.");
    }
  }
}

async function runBudgetAlertEvaluation(): Promise<void> {
  try {
    await evaluateBudgetAlerts();
  } catch {
    // Notification failures must not interrupt transaction operations.
  }
}

async function resolveCategorySnapshot(
  categoryId: string | null | undefined,
  type: "income" | "expense",
  allowArchived = false
): Promise<{
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
}> {
  if (!categoryId) {
    throw new Error("Select a transaction category.");
  }

  const category = await categoryRepository.getById(categoryId);

  if (!category) throw new Error("Selected category was not found.");
  if (category.type !== type) throw new Error("Selected category type does not match the transaction.");
  if (category.isArchived && !allowArchived) {
    throw new Error("This category is archived. Select an active category.");
  }

  return {
    categoryName: category.name,
    categoryIcon: category.icon,
    categoryColor: category.color
  };
}

interface TransactionState {
  transactions: Transaction[];
  isLoading: boolean;
  isHydrated: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  reload: () => Promise<void>;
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

  reload: async () => {
    await initializeDatabase();
    const transactions = await transactionRepository.getAll();
    set({ transactions, error: null });
  },

  addTransaction: async (input) => {
    await get().hydrate();

    const validated = transactionSchema.parse(input);
    await enforceAccountPermissions(validated);
  
    const categorySnapshot = validated.type === "transfer"
      ? {
          categoryName: null,
          categoryIcon: null,
          categoryColor: null
        }
      : await resolveCategorySnapshot(validated.categoryId, validated.type);

    const now = new Date().toISOString();

    const transaction: Transaction = {
      id: createId(),
      type: validated.type,
      amount: validated.amount,
      title: validated.title,
      description: validated.description ?? null,
      categoryId: validated.categoryId ?? null,
      categoryDetail:
        validated.type !== "transfer" &&
        (validated.categoryId === "other_expense" || validated.categoryId === "other_income")
          ? validated.categoryDetail?.trim() || null
          : null,
      ...categorySnapshot,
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
      categoryDetail:
        nextType === "transfer"
          ? undefined
          : input.categoryDetail !== undefined
            ? input.categoryDetail
            : existing.categoryDetail ?? undefined,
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
    await enforceAccountPermissions(validated);

    let categorySnapshot = {
      categoryName: null as string | null,
      categoryIcon: null as string | null,
      categoryColor: null as string | null
    };

    if (validated.type !== "transfer" && validated.categoryId) {
      if (validated.categoryId === existing.categoryId) {
        const category = await categoryRepository.getById(validated.categoryId);

        if (category && category.type !== validated.type) {
          throw new Error("Selected category type does not match the transaction.");
        }

        categorySnapshot = {
          categoryName: existing.categoryName ?? category?.name ?? null,
          categoryIcon: existing.categoryIcon ?? category?.icon ?? null,
          categoryColor: existing.categoryColor ?? category?.color ?? null
        };
      } else {
        categorySnapshot = await resolveCategorySnapshot(
          validated.categoryId,
          validated.type
        );
      }
    }

    const updated: Transaction = {
      ...existing,
      ...validated,
      description: validated.description ?? null,
      categoryId: validated.categoryId ?? null,
      categoryDetail:
        validated.type !== "transfer" &&
        (validated.categoryId === "other_expense" || validated.categoryId === "other_income")
          ? validated.categoryDetail?.trim() || null
          : null,
      ...categorySnapshot,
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
