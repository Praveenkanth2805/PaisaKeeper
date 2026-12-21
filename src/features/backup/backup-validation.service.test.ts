import { describe, expect, it } from "vitest";
import { parseAndValidateBackup } from "./backup-validation.service";

const createdAt = "2026-12-21T12:00:00.000Z";

function createBackup(databaseVersion: number): Record<string, unknown> {
  const legacyAccount = {
    id: "account-1",
    name: "Main account",
    type: "bank",
    openingBalance: 10000,
    currentBalance: 12500,
    institution: null,
    accountNumberLastFour: null,
    color: "#2563EB",
    icon: "landmark",
    isArchived: 0,
    createdAt,
    updatedAt: createdAt,
    deletedAt: null,
    version: 1,
    syncStatus: "pending"
  };
  const secondAccount = {
    ...legacyAccount,
    id: "account-2",
    name: "Savings",
    type: "savings"
  };

  if (databaseVersion >= 9) {
    Object.assign(legacyAccount, {
      showOnHome: 0,
      transactionPermission: "income_only"
    });
    Object.assign(secondAccount, {
      showOnHome: 1,
      transactionPermission: "disabled"
    });
  }
  if (databaseVersion >= 10) {
    Object.assign(legacyAccount, {
      showInAccountList: 0,
      showInTransactionHistory: 1,
      showInReports: 0
    });
    Object.assign(secondAccount, {
      showInAccountList: 1,
      showInTransactionHistory: 0,
      showInReports: 1
    });
  }

  const reminderSchedule = databaseVersion >= 10
    ? { dueDate: null, selectedWeekdays: "[1]", selectedMonthDays: "[20]" }
    : { dueDate: "2026-12-21", selectedWeekdays: null, selectedMonthDays: null };

  return {
    app: "PaisaKeeper",
    appVersion: "1.2.2",
    backupFormatVersion: 1,
    databaseVersion,
    createdAt,
    data: {
      accounts: [legacyAccount, secondAccount],
      categories: [
        {
          id: "category-income",
          name: "Salary",
          icon: "briefcase-business",
          color: "#16A34A",
          type: "income",
          isArchived: 0,
          createdAt,
          updatedAt: createdAt,
          deletedAt: null,
          version: 1,
          syncStatus: "pending"
        },
        {
          id: "category-expense",
          name: "Food",
          icon: "utensils",
          color: "#F59E0B",
          type: "expense",
          isArchived: 0,
          createdAt,
          updatedAt: createdAt,
          deletedAt: null,
          version: 1,
          syncStatus: "pending"
        }
      ],
      transactions: [
        {
          id: "income-1",
          type: "income",
          amount: 5000,
          title: "Salary",
          description: null,
          categoryId: "category-income",
          accountId: "account-1",
          destinationAccountId: null,
          paymentMethod: "bank_transfer",
          transactionDate: "2026-12-20",
          receiptUri: null,
          isRecurring: 0,
          recurringRuleId: null,
          createdAt,
          updatedAt: createdAt,
          deletedAt: null,
          version: 1,
          syncStatus: "pending",
          categoryName: "Salary",
          categoryIcon: "briefcase-business",
          categoryColor: "#16A34A",
          categoryDetail: null
        },
        {
          id: "transfer-1",
          type: "transfer",
          amount: 2500,
          title: "Savings transfer",
          description: null,
          categoryId: null,
          accountId: "account-1",
          destinationAccountId: "account-2",
          paymentMethod: "bank_transfer",
          transactionDate: "2026-12-21",
          receiptUri: null,
          isRecurring: 0,
          recurringRuleId: null,
          createdAt,
          updatedAt: createdAt,
          deletedAt: null,
          version: 1,
          syncStatus: "pending",
          categoryName: null,
          categoryIcon: null,
          categoryColor: null,
          categoryDetail: null
        }
      ],
      budgets: [{
        id: "budget-1",
        categoryId: "category-expense",
        limitAmount: 8000,
        month: "2026-12",
        createdAt,
        updatedAt: createdAt
      }],
      savings_goals: [{
        id: "goal-1",
        name: "Emergency fund",
        targetAmount: 100000,
        savedAmount: 25000,
        targetDate: null,
        createdAt,
        updatedAt: createdAt
      }],
      notification_preferences: [{
        id: 1,
        notificationsEnabled: 1,
        billRemindersEnabled: 1,
        budgetAlertsEnabled: 1,
        savingsRemindersEnabled: 1,
        recurringRemindersEnabled: 1,
        createdAt,
        updatedAt: createdAt
      }],
      bill_reminders: [
        {
          id: "reminder-weekly",
          title: "Weekly bill",
          amount: 1000,
          ...reminderSchedule,
          reminderTime: "09:00",
          remindBeforeDays: 1,
          repeatFrequency: "weekly",
          selectedDates: null,
          isEnabled: 1,
          scheduledNotificationId: null,
          lastNotifiedAt: null,
          createdAt,
          updatedAt: createdAt,
          deletedAt: null,
          version: 1,
          syncStatus: "pending"
        },
        {
          id: "reminder-monthly",
          title: "Monthly bill",
          amount: 2000,
          dueDate: databaseVersion >= 10 ? null : "2026-12-20",
          reminderTime: "09:00",
          remindBeforeDays: 1,
          repeatFrequency: "monthly",
          selectedDates: null,
          selectedWeekdays: null,
          selectedMonthDays: databaseVersion >= 10 ? "[20]" : null,
          isEnabled: 1,
          scheduledNotificationId: null,
          lastNotifiedAt: null,
          createdAt,
          updatedAt: createdAt,
          deletedAt: null,
          version: 1,
          syncStatus: "pending"
        }
      ],
      notification_inbox: [{
        id: "notification-1",
        notificationId: null,
        type: "bill",
        title: "Bill reminder",
        body: "A bill is due",
        data: null,
        scheduledFor: createdAt,
        status: databaseVersion >= 8 ? "missed" : "delivered",
        createdAt,
        deliveredAt: createdAt,
        readAt: null
      }],
      budget_alert_history: [{
        id: "alert-1",
        budgetId: "budget-1",
        month: "2026-12",
        threshold: 80,
        createdAt
      }]
    }
  };
}

describe("backup version migrations", () => {
  it.each([6, 7, 8, 9, 10])("migrates version %i to current schema without losing records", (version) => {
    const serialized = JSON.stringify(createBackup(version));
    const backup = parseAndValidateBackup(serialized);

    expect(backup.databaseVersion).toBe(10);
    expect(backup.data.accounts.map((account) => account.id)).toEqual(["account-1", "account-2"]);
    expect(backup.data.transactions.map((transaction) => [transaction.id, transaction.amount])).toEqual([
      ["income-1", 5000],
      ["transfer-1", 2500]
    ]);
    expect(backup.data.categories).toHaveLength(2);
    expect(backup.data.budgets[0].id).toBe("budget-1");
    expect(backup.data.savings_goals[0].savedAmount).toBe(25000);
    expect(backup.data.notification_preferences[0].notificationsEnabled).toBe(1);
    expect(backup.data.notification_inbox[0].status).toBe(version >= 8 ? "missed" : "delivered");
    expect(backup.data.budget_alert_history[0].id).toBe("alert-1");
    expect(backup.data.bill_reminders[0].selectedWeekdays).toBe(version >= 10 ? "[1]" : "[1]");
    expect(backup.data.bill_reminders[1].selectedMonthDays).toBe("[20]");
    expect(backup.data.bill_reminders[0].dueDate).toBeNull();
    expect(backup.data.accounts[0].createdAt).toBe(createdAt);

    if (version < 9) {
      expect(backup.data.accounts[0].showOnHome).toBe(1);
      expect(backup.data.accounts[0].transactionPermission).toBe("full");
    } else {
      expect(backup.data.accounts[0].showOnHome).toBe(0);
      expect(backup.data.accounts[0].transactionPermission).toBe("income_only");
    }
    if (version < 10) {
      expect(backup.data.accounts[0].showInAccountList).toBe(1);
      expect(backup.data.accounts[0].showInTransactionHistory).toBe(1);
      expect(backup.data.accounts[0].showInReports).toBe(1);
    } else {
      expect(backup.data.accounts[0].showInAccountList).toBe(0);
      expect(backup.data.accounts[0].showInTransactionHistory).toBe(1);
      expect(backup.data.accounts[0].showInReports).toBe(0);
    }
  });

  it.each([5, 11, "9", null])("rejects unsupported or malformed database version %s", (version) => {
    const backup = createBackup(10);
    backup.databaseVersion = version;
    expect(() => parseAndValidateBackup(JSON.stringify(backup))).toThrow(/database version/i);
  });

  it("rejects duplicate record IDs instead of silently replacing records", () => {
    const backup = createBackup(10);
    const data = backup.data as Record<string, unknown>;
    const transactions = data.transactions as Record<string, unknown>[];
    transactions.push({ ...transactions[0] });
    expect(() => parseAndValidateBackup(JSON.stringify(backup))).toThrow(/Duplicate ID/);
  });

  it("preserves budget alert history after its budget has been deleted", () => {
    const backup = createBackup(10);
    const data = backup.data as Record<string, unknown>;
    data.budgets = [];
    const alerts = data.budget_alert_history as Record<string, unknown>[];
    alerts[0].budgetId = "rp_17";

    const restored = parseAndValidateBackup(JSON.stringify(backup));

    expect(restored.data.budgets).toHaveLength(0);
    expect(restored.data.budget_alert_history).toEqual([
      expect.objectContaining({ id: "alert-1", budgetId: "rp_17", threshold: 80 })
    ]);
  });

  it("does not mutate the serialized original backup", () => {
    const serialized = JSON.stringify(createBackup(9));
    const original = serialized;
    parseAndValidateBackup(serialized);
    expect(serialized).toBe(original);
  });
});
