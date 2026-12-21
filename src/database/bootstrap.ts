import { getDatabase } from './client';
import { accountRepository } from './repositories/account.repository';
import type { Account } from '@/types/account.types';

const DEFAULT_ACCOUNTS: Account[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Cash',
    type: 'cash',
    openingBalance: 0,
    currentBalance: 0,
    institution: null,
    accountNumberLastFour: null,
    color: '#16A34A',
    icon: 'wallet',
    isArchived: false,
    showOnHome: true,
    showInAccountList: true,
    showInTransactionHistory: true,
    showInReports: true,
    transactionPermission: "full",
    createdAt: '2026-11-29T00:00:00.000Z',
    updatedAt: '2026-11-29T00:00:00.000Z',
    deletedAt: null,
    version: 1,
    syncStatus: 'pending',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Bank Account',
    type: 'bank',
    openingBalance: 0,
    currentBalance: 0,
    institution: null,
    accountNumberLastFour: null,
    color: '#2563EB',
    icon: 'landmark',
    isArchived: false,
    showOnHome: true,
    showInAccountList: true,
    showInTransactionHistory: true,
    showInReports: true,
    transactionPermission: "full",
    createdAt: '2026-11-29T00:00:00.000Z',
    updatedAt: '2026-11-29T00:00:00.000Z',
    deletedAt: null,
    version: 1,
    syncStatus: 'pending',
  },
];

let bootstrapPromise: Promise<void> | null = null;

export async function initializeDatabase(): Promise<void> {
  if (bootstrapPromise) return bootstrapPromise;

  bootstrapPromise = (async () => {
    await getDatabase();

    for (const account of DEFAULT_ACCOUNTS) {
      const existing = await accountRepository.getById(account.id);

      if (!existing) {
        await accountRepository.create(account);
      }
    }
  })();

  try {
    await bootstrapPromise;
  } catch (error) {
    bootstrapPromise = null;
    throw error;
  }
}
