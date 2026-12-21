import { beforeEach, describe, expect, it, vi } from "vitest";

const harness = vi.hoisted(() => {
  const events: string[] = [];
  const state: Record<string, Record<string, unknown>[]> = {
    accounts: [], transactions: [], categories: [], budgets: [], savings_goals: [],
    notification_preferences: [], bill_reminders: [], notification_inbox: [],
    budget_alert_history: []
  };
  const safetySnapshots: Record<string, Record<string, unknown>[]>[] = [];
  let writeTarget = state;
  const cloneState = (source: Record<string, Record<string, unknown>[]>) =>
    JSON.parse(JSON.stringify(source)) as Record<string, Record<string, unknown>[]>;
  const columnNames: Record<string, string[]> = {
    accounts: ["id", "name", "type", "openingBalance", "currentBalance", "institution", "accountNumberLastFour", "color", "icon", "isArchived", "showOnHome", "showInAccountList", "showInTransactionHistory", "showInReports", "transactionPermission", "createdAt", "updatedAt", "deletedAt", "version", "syncStatus"],
    transactions: ["id", "type", "amount", "title", "description", "categoryId", "accountId", "destinationAccountId", "paymentMethod", "transactionDate", "receiptUri", "isRecurring", "recurringRuleId", "createdAt", "updatedAt", "deletedAt", "version", "syncStatus", "categoryName", "categoryIcon", "categoryColor", "categoryDetail"],
    categories: ["id", "name", "icon", "color", "type", "isArchived", "createdAt", "updatedAt", "deletedAt", "version", "syncStatus"],
    budgets: ["id", "categoryId", "limitAmount", "month", "createdAt", "updatedAt"],
    savings_goals: ["id", "name", "targetAmount", "savedAmount", "targetDate", "createdAt", "updatedAt"],
    notification_preferences: ["id", "notificationsEnabled", "billRemindersEnabled", "budgetAlertsEnabled", "savingsRemindersEnabled", "recurringRemindersEnabled", "createdAt", "updatedAt"],
    bill_reminders: ["id", "title", "amount", "dueDate", "reminderTime", "remindBeforeDays", "repeatFrequency", "selectedDates", "selectedWeekdays", "selectedMonthDays", "isEnabled", "scheduledNotificationId", "lastNotifiedAt", "createdAt", "updatedAt", "deletedAt", "version", "syncStatus"],
    notification_inbox: ["id", "notificationId", "type", "title", "body", "data", "scheduledFor", "status", "createdAt", "deliveredAt", "readAt"],
    budget_alert_history: ["id", "budgetId", "month", "threshold", "createdAt"]
  };
  const runAsync = vi.fn(async (sql: string, ...params: unknown[]) => {
    const deleteMatch = /^DELETE FROM "([^"]+)"/.exec(sql);
    if (deleteMatch) {
      events.push(`delete:${deleteMatch[1]}`);
      writeTarget[deleteMatch[1]] = [];
    }
    const insertMatch = /^INSERT INTO "([^"]+)" \((.*?)\) VALUES/.exec(sql);
    if (insertMatch) {
      const table = insertMatch[1];
      const columns = [...insertMatch[2].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
      events.push(`insert:${table}`);
      writeTarget[table].push(Object.fromEntries(columns.map((column, index) => [column, params[index]])));
    }
    return { changes: 1 };
  });
  const tx = {
    runAsync,
    getAllAsync: vi.fn(async (sql: string) => sql === "PRAGMA foreign_key_check" ? [] : []),
    getFirstAsync: vi.fn(async () => ({ integrity_check: "ok" }))
  };
  const database = {
    execAsync: vi.fn(async () => undefined),
    getAllAsync: vi.fn(async (sql: string) => {
      const table = /PRAGMA table_info\("([^"]+)"\)/.exec(sql)?.[1];
      return (columnNames[table ?? ""] ?? []).map((name) => ({ name }));
    }),
    withExclusiveTransactionAsync: vi.fn(async (callback: (transaction: typeof tx) => Promise<void>) => {
      const workingState = cloneState(state);
      writeTarget = workingState;
      try {
        await callback(tx);
        for (const table of Object.keys(state)) state[table] = workingState[table];
      } finally {
        writeTarget = state;
      }
    })
  };
  return {
    events,
    state,
    safetySnapshots,
    runAsync,
    tx,
    database,
    decryptLocal: vi.fn<(...args: unknown[]) => Promise<string>>(),
    decryptDrive: vi.fn<(...args: unknown[]) => Promise<string>>(),
    createEncryptedBackup: vi.fn(async () => {
      events.push("safety-backup");
      safetySnapshots.push(cloneState(state));
      return { uri: "file://safety-backup", createdAt: "2026-12-21T12:00:00.000Z" };
    }),
    getSettings: vi.fn(async () => ({ driveRestoreSafetyBackupUri: null })),
    setSafetyUri: vi.fn(async () => undefined),
    clearSafetyUri: vi.fn(async () => undefined),
    accountReload: vi.fn(async () => undefined),
    categoryReload: vi.fn(async () => undefined),
    transactionReload: vi.fn(async () => undefined)
  };
});

vi.mock("expo-secure-store", () => ({
  getItemAsync: vi.fn(async () => null),
  setItemAsync: vi.fn(async () => undefined),
  deleteItemAsync: vi.fn(async () => undefined)
}));
vi.mock("../../database/client", () => ({ getDatabase: async () => harness.database }));
vi.mock("./backup-crypto.service", () => ({
  decryptBackupPayload: (...args: unknown[]) => harness.decryptLocal(...args),
  decryptDriveBackupPayload: (...args: unknown[]) => harness.decryptDrive(...args),
  generateDriveEncryptionKey: async () => "test-drive-key"
}));
vi.mock("./backup.service", () => ({ createEncryptedBackup: () => harness.createEncryptedBackup() }));
vi.mock("./backup-storage.service", () => ({ readEncryptedBackup: async () => "opaque-safety-envelope" }));
vi.mock("./backup-settings.service", () => ({
  backupSettingsService: {
    get: () => harness.getSettings(),
    setDriveRestoreSafetyBackupUri: () => harness.setSafetyUri(),
    clearDriveRestoreSafetyBackup: () => harness.clearSafetyUri()
  }
}));
vi.mock("../notifications/bill-reminder.utils", () => ({ rebuildBillReminderSchedules: async () => undefined }));
vi.mock("../notifications/notification-preferences.repository", () => ({
  notificationPreferencesRepository: { get: async () => ({ notificationsEnabled: false, billRemindersEnabled: false }) }
}));
vi.mock("../../store/account.store", () => ({ useAccountStore: { getState: () => ({ reload: harness.accountReload }) } }));
vi.mock("../../store/category.store", () => ({ useCategoryStore: { getState: () => ({ reload: harness.categoryReload }) } }));
vi.mock("../../store/transaction.store", () => ({ useTransactionStore: { getState: () => ({ reload: harness.transactionReload }) } }));

import { restoreEncryptedBackup, restoreGoogleDriveBackup } from "./backup-restore.service";

const createdAt = "2026-12-21T12:00:00.000Z";

function createVersion9Backup(): string {
  return JSON.stringify({
    app: "PaisaKeeper",
    appVersion: "1.2.2",
    backupFormatVersion: 1,
    databaseVersion: 9,
    createdAt,
    data: {
      accounts: [{
        id: "account-1", name: "Main", type: "bank", openingBalance: 5000,
        currentBalance: 6500, institution: null, accountNumberLastFour: null,
        color: "#2563EB", icon: "landmark", isArchived: 0, showOnHome: 0,
        transactionPermission: "income_only", createdAt, updatedAt: createdAt,
        deletedAt: null, version: 1, syncStatus: "pending"
      }],
      categories: [{
        id: "category-income", name: "Salary", icon: "briefcase-business",
        color: "#16A34A", type: "income", isArchived: 0, createdAt,
        updatedAt: createdAt, deletedAt: null, version: 1, syncStatus: "pending"
      }, {
        id: "category-expense", name: "Food", icon: "utensils",
        color: "#F59E0B", type: "expense", isArchived: 0, createdAt,
        updatedAt: createdAt, deletedAt: null, version: 1, syncStatus: "pending"
      }],
      transactions: [{
        id: "income-1", type: "income", amount: 1500, title: "Salary",
        description: null, categoryId: "category-income", accountId: "account-1",
        destinationAccountId: null, paymentMethod: "bank_transfer",
        transactionDate: "2026-12-20", receiptUri: null, isRecurring: 0,
        recurringRuleId: null, createdAt, updatedAt: createdAt, deletedAt: null,
        version: 1, syncStatus: "pending", categoryName: "Salary",
        categoryIcon: "briefcase-business", categoryColor: "#16A34A", categoryDetail: null
      }, {
        id: "expense-1", type: "expense", amount: 450, title: "Lunch",
        description: null, categoryId: "category-expense", accountId: "account-1",
        destinationAccountId: null, paymentMethod: "upi", transactionDate: "2026-12-20",
        receiptUri: null, isRecurring: 0, recurringRuleId: null, createdAt,
        updatedAt: createdAt, deletedAt: null, version: 1, syncStatus: "pending",
        categoryName: "Food", categoryIcon: "utensils", categoryColor: "#F59E0B",
        categoryDetail: null
      }],
      budgets: [{
        id: "budget-1", categoryId: "category-expense", limitAmount: 3000,
        month: "2026-12", createdAt, updatedAt: createdAt
      }],
      savings_goals: [{
        id: "goal-1", name: "Emergency fund", targetAmount: 50000,
        savedAmount: 12000, targetDate: null, createdAt, updatedAt: createdAt
      }],
      notification_preferences: [{
        id: 1, notificationsEnabled: 1, billRemindersEnabled: 1,
        budgetAlertsEnabled: 1, savingsRemindersEnabled: 1, recurringRemindersEnabled: 1,
        createdAt, updatedAt: createdAt
      }],
      bill_reminders: [],
      notification_inbox: [{
        id: "notification-1", notificationId: null, type: "bill", title: "Bill",
        body: "Due", data: null, scheduledFor: createdAt, status: "missed",
        createdAt, deliveredAt: createdAt, readAt: null
      }],
      budget_alert_history: [{
        id: "alert-1", budgetId: "budget-1", month: "2026-12", threshold: 80,
        createdAt
      }, {
        id: "rp_17", budgetId: "deleted-budget", month: "2026-11", threshold: 100,
        createdAt
      }]
    }
  });
}

describe("shared local and Google Drive restore migration pipeline", () => {
  beforeEach(() => {
    harness.events.length = 0;
    harness.safetySnapshots.length = 0;
    for (const table of Object.keys(harness.state)) harness.state[table] = [];
    harness.runAsync.mockClear();
    harness.database.execAsync.mockClear();
    harness.database.getAllAsync.mockClear();
    harness.database.withExclusiveTransactionAsync.mockClear();
    harness.tx.getAllAsync.mockClear();
    harness.tx.getFirstAsync.mockClear();
    harness.decryptLocal.mockReset();
    harness.decryptDrive.mockReset();
    harness.createEncryptedBackup.mockClear();
    harness.getSettings.mockClear();
    harness.setSafetyUri.mockClear();
    harness.clearSafetyUri.mockClear();
    harness.accountReload.mockClear();
    harness.categoryReload.mockClear();
    harness.transactionReload.mockClear();
  });

  it.each([
    ["fresh local restore", "local"],
    ["existing database Google Drive restore", "drive"]
  ] as const)("migrates and safely restores through the %s path", async (scenario, format) => {
    if (scenario.startsWith("existing")) {
      harness.state.accounts.push({ id: "old-account", name: "Existing user data" });
      harness.state.transactions.push({ id: "old-transaction", amount: 777 });
    }
    const backupJson = createVersion9Backup();
    if (format === "local") harness.decryptLocal.mockResolvedValue(backupJson);
    else harness.decryptDrive.mockResolvedValue(backupJson);

    const result = format === "local"
      ? await restoreEncryptedBackup("local-envelope", "a test password")
      : await restoreGoogleDriveBackup("drive-envelope", "test-drive-key");

    expect(result.safetyBackupUri).toBe("file://safety-backup");
    expect(harness.createEncryptedBackup).toHaveBeenCalledOnce();
    expect(harness.safetySnapshots).toHaveLength(1);
    if (scenario.startsWith("existing")) {
      expect(harness.safetySnapshots[0].accounts[0].id).toBe("old-account");
      expect(harness.safetySnapshots[0].transactions[0].id).toBe("old-transaction");
    } else {
      expect(harness.safetySnapshots[0].accounts).toHaveLength(0);
    }
    expect(harness.decryptLocal).toHaveBeenCalledTimes(format === "local" ? 1 : 0);
    expect(harness.decryptDrive).toHaveBeenCalledTimes(format === "drive" ? 1 : 0);

    const safetyIndex = harness.events.indexOf("safety-backup");
    const firstDeleteIndex = harness.events.findIndex((event) => event.startsWith("delete:"));
    expect(safetyIndex).toBeGreaterThanOrEqual(0);
    expect(firstDeleteIndex).toBeGreaterThan(safetyIndex);

    const inserts = harness.runAsync.mock.calls
      .map(([sql, ...params]) => ({ sql, params }))
      .filter(({ sql }) => /^INSERT INTO/.test(sql));
    expect(inserts.map(({ sql }) => sql.match(/"([^"]+)"/)?.[1])).toEqual([
      "accounts", "categories", "categories", "transactions", "transactions",
      "budgets", "savings_goals",
      "notification_preferences", "notification_inbox", "budget_alert_history",
      "budget_alert_history"
    ]);
    const accountInsert = inserts.find(({ sql }) => sql.includes('"accounts"'))!;
    expect(accountInsert.sql).toContain('"showInAccountList"');
    expect(accountInsert.params).toContain(1);
    const transactionInsert = inserts.find(({ sql }) => sql.includes('"transactions"'))!;
    expect(transactionInsert.params).toContain("income-1");
    expect(transactionInsert.params).toContain(1500);
    const goalInsert = inserts.find(({ sql }) => sql.includes('"savings_goals"'))!;
    expect(goalInsert.params).toContain(12000);
    expect(harness.state.accounts).toHaveLength(1);
    expect(harness.state.accounts[0].showInReports).toBe(1);
    expect(harness.state.transactions).toHaveLength(2);
    expect(harness.state.transactions[0].amount).toBe(1500);
    expect(harness.state.categories).toHaveLength(2);
    expect(harness.state.budgets[0].limitAmount).toBe(3000);
    expect(harness.state.savings_goals[0].savedAmount).toBe(12000);
    expect(harness.state.notification_inbox[0].status).toBe("missed");
    expect(harness.state.budget_alert_history).toHaveLength(2);
    expect(harness.state.budget_alert_history[1].id).toBe("rp_17");
    expect(harness.state.budget_alert_history[1].budgetId).toBe("deleted-budget");
    expect(harness.accountReload).toHaveBeenCalledOnce();
    expect(harness.categoryReload).toHaveBeenCalledOnce();
    expect(harness.transactionReload).toHaveBeenCalledOnce();
  });

  it("rejects an unsupported backup without creating a safety backup or changing existing data", async () => {
    harness.state.accounts.push({ id: "existing-account", name: "Keep me" });
    harness.state.transactions.push({ id: "existing-transaction", amount: 999 });
    const unsupported = JSON.parse(createVersion9Backup()) as Record<string, unknown>;
    unsupported.databaseVersion = 11;
    harness.decryptLocal.mockResolvedValue(JSON.stringify(unsupported));

    await expect(restoreEncryptedBackup("local-envelope", "a test password"))
      .rejects.toThrow(/unsupported backup database version 11/i);

    expect(harness.createEncryptedBackup).not.toHaveBeenCalled();
    expect(harness.events.some((event) => event.startsWith("delete:"))).toBe(false);
    expect(harness.state.accounts).toEqual([{ id: "existing-account", name: "Keep me" }]);
    expect(harness.state.transactions).toEqual([{ id: "existing-transaction", amount: 999 }]);
  });
});
