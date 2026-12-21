
import { DATABASE_VERSION } from "../../database/schema";
import {
  BACKUP_FORMAT_VERSION,
  BACKUP_TABLE_NAMES,
  type BackupPayload,
  type BackupRow
} from "./backup.types";

export class BackupValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackupValidationError";
  }
}

function fail(message: string): never {
  throw new BackupValidationError(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(row: BackupRow, field: string, table: string): string {
  const value = row[field];

  if (typeof value !== "string" || !value.trim()) {
    return fail(`Invalid "${field}" in "${table}".`);
  }

  return value;
}

function nullableString(row: BackupRow, field: string, table: string): void {
  const value = row[field];

  if (value !== null && typeof value !== "string") {
    fail(`Invalid "${field}" in "${table}".`);
  }
}

function integer(
  row: BackupRow,
  field: string,
  table: string,
  minimum = 0
): number {
  const value = row[field];

  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < minimum
  ) {
    return fail(`Invalid "${field}" in "${table}".`);
  }

  return value;
}

function flag(row: BackupRow, field: string, table: string): void {
  const value = row[field];

  if (value !== 0 && value !== 1 && value !== false && value !== true) {
    fail(`Invalid "${field}" flag in "${table}".`);
  }
}

function validDate(value: string): boolean {
  return Number.isFinite(Date.parse(value));
}

const CURRENT_TABLE_COLUMNS: Record<typeof BACKUP_TABLE_NAMES[number], readonly string[]> = {
  accounts: [
    "id", "name", "type", "openingBalance", "currentBalance", "institution",
    "accountNumberLastFour", "color", "icon", "isArchived", "showOnHome",
    "showInAccountList", "showInTransactionHistory", "showInReports",
    "transactionPermission", "createdAt", "updatedAt", "deletedAt", "version",
    "syncStatus"
  ],
  transactions: [
    "id", "type", "amount", "title", "description", "categoryId", "accountId",
    "destinationAccountId", "paymentMethod", "transactionDate", "receiptUri",
    "isRecurring", "recurringRuleId", "createdAt", "updatedAt", "deletedAt",
    "version", "syncStatus", "categoryName", "categoryIcon", "categoryColor",
    "categoryDetail"
  ],
  categories: [
    "id", "name", "icon", "color", "type", "isArchived", "createdAt",
    "updatedAt", "deletedAt", "version", "syncStatus"
  ],
  budgets: ["id", "categoryId", "limitAmount", "month", "createdAt", "updatedAt"],
  savings_goals: [
    "id", "name", "targetAmount", "savedAmount", "targetDate", "createdAt",
    "updatedAt"
  ],
  notification_preferences: [
    "id", "notificationsEnabled", "billRemindersEnabled", "budgetAlertsEnabled",
    "savingsRemindersEnabled", "recurringRemindersEnabled", "createdAt", "updatedAt"
  ],
  bill_reminders: [
    "id", "title", "amount", "dueDate", "reminderTime", "remindBeforeDays",
    "repeatFrequency", "selectedDates", "selectedWeekdays", "selectedMonthDays",
    "isEnabled", "scheduledNotificationId", "lastNotifiedAt", "createdAt",
    "updatedAt", "deletedAt", "version", "syncStatus"
  ],
  notification_inbox: [
    "id", "notificationId", "type", "title", "body", "data", "scheduledFor",
    "status", "createdAt", "deliveredAt", "readAt"
  ],
  budget_alert_history: ["id", "budgetId", "month", "threshold", "createdAt"]
};

function validateCurrentTableColumns(data: Record<string, unknown>): void {
  for (const table of BACKUP_TABLE_NAMES) {
    const rows = data[table] as BackupRow[];
    const expected = new Set(CURRENT_TABLE_COLUMNS[table]);

    for (let index = 0; index < rows.length; index++) {
      const rowColumns = new Set(Object.keys(rows[index]));
      const missing = CURRENT_TABLE_COLUMNS[table].filter((column) => !rowColumns.has(column));
      const unknown = [...rowColumns].filter((column) => !expected.has(column));

      if (missing.length) {
        fail(`Backup table "${table}" row ${index} is missing current columns: ${missing.join(", ")}.`);
      }
      if (unknown.length) {
        fail(`Backup table "${table}" row ${index} has unsupported columns: ${unknown.join(", ")}.`);
      }
    }
  }
}

function tableRows(data: Record<string, unknown>, table: string): BackupRow[] | null {
  const value = data[table];
  if (!Array.isArray(value)) return null;
  return value.filter(isRecord);
}

function legacyDateParts(value: unknown): { weekday: number; monthDay: number } | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const monthDay = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, monthDay));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== monthDay
  ) {
    return null;
  }

  return { weekday: date.getUTCDay(), monthDay };
}

function hasScheduleSelection(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value !== "string") return true;

  try {
    const parsed: unknown = JSON.parse(value);
    return !Array.isArray(parsed) || parsed.length > 0;
  } catch {
    return true;
  }
}

function migrateLegacyReminderSchedules(data: Record<string, unknown>): void {
  const reminders = tableRows(data, "bill_reminders");
  if (!reminders) return;

  for (const reminder of reminders) {
    if (reminder.selectedDates === undefined) reminder.selectedDates = null;
    if (reminder.selectedWeekdays === undefined) reminder.selectedWeekdays = null;
    if (reminder.selectedMonthDays === undefined) reminder.selectedMonthDays = null;

    const parts = legacyDateParts(reminder.dueDate);
    if (reminder.repeatFrequency === "weekly" && !hasScheduleSelection(reminder.selectedWeekdays) && parts) {
      reminder.selectedWeekdays = JSON.stringify([parts.weekday]);
    }
    if (reminder.repeatFrequency === "monthly" && !hasScheduleSelection(reminder.selectedMonthDays) && parts) {
      reminder.selectedMonthDays = JSON.stringify([parts.monthDay]);
    }

    if (["multiple", "daily", "weekly", "monthly"].includes(String(reminder.repeatFrequency))) {
      reminder.dueDate = null;
    }
  }
}

function migrateAccountSettings(
  data: Record<string, unknown>,
  fields: readonly [string, unknown][]
): void {
  const accounts = tableRows(data, "accounts");
  if (!accounts) return;

  for (const account of accounts) {
    for (const [field, defaultValue] of fields) {
      if (account[field] === undefined) account[field] = defaultValue;
    }
  }
}

type BackupMigration = (data: Record<string, unknown>) => void;

const BACKUP_MIGRATIONS: Record<number, BackupMigration> = {
  6: (data) => migrateLegacyReminderSchedules(data),
  7: (data) => migrateLegacyReminderSchedules(data),
  8: (data) => {
    migrateLegacyReminderSchedules(data);
    migrateAccountSettings(data, [
      ["showOnHome", 1],
      ["transactionPermission", "full"]
    ]);
  },
  9: (data) => {
    migrateLegacyReminderSchedules(data);
    migrateAccountSettings(data, [
      ["showInAccountList", 1],
      ["showInTransactionHistory", 1],
      ["showInReports", 1]
    ]);
  }
};

function migrateBackupToCurrent(value: Record<string, unknown>): void {
  const initialVersion = value.databaseVersion;
  if (!Number.isSafeInteger(initialVersion)) {
    fail("Backup database version is invalid.");
  }
  if (Number(initialVersion) < 6 || Number(initialVersion) > DATABASE_VERSION) {
    fail(`Unsupported backup database version ${String(initialVersion)}. This app supports versions 6 through ${DATABASE_VERSION}.`);
  }
  if (!isRecord(value.data)) {
    fail("Backup data section is missing or invalid.");
  }

  while (Number(value.databaseVersion) < DATABASE_VERSION) {
    const version = Number(value.databaseVersion);
    const migration = BACKUP_MIGRATIONS[version];
    if (!migration) {
      fail(`No safe backup migration is available from database version ${version}.`);
    }

    migration(value.data);
    value.databaseVersion = version + 1;
  }

  // Older database migrations retained due dates for recurring reminders;
  // normalize those rows even when they were re-exported by a newer app.
  migrateLegacyReminderSchedules(value.data);
}

function validateRows(table: string, value: unknown): asserts value is BackupRow[] {
  if (!Array.isArray(value)) {
    fail(`Backup table "${table}" must be an array.`);
  }

  for (let index = 0; index < value.length; index++) {
    if (!isRecord(value[index])) {
      fail(`Invalid row in "${table}" at index ${index}.`);
    }
  }
}

function uniqueIds(rows: BackupRow[], table: string): Set<string> {
  const ids = new Set<string>();

  for (const row of rows) {
    const id = requiredString(row, "id", table);

    if (ids.has(id)) {
      fail(`Duplicate ID "${id}" in "${table}".`);
    }

    ids.add(id);
  }

  return ids;
}

function validateBackupData(data: Record<string, unknown>): void {
  for (const table of BACKUP_TABLE_NAMES) {
    validateRows(table, data[table]);
  }
  validateCurrentTableColumns(data);

  const accounts = data.accounts as BackupRow[];
  const categories = data.categories as BackupRow[];
  const transactions = data.transactions as BackupRow[];
  const budgets = data.budgets as BackupRow[];
  const savingsGoals = data.savings_goals as BackupRow[];
  const preferences = data.notification_preferences as BackupRow[];
  const reminders = data.bill_reminders as BackupRow[];
  const inbox = data.notification_inbox as BackupRow[];
  const alertHistory = data.budget_alert_history as BackupRow[];

  const accountIds = uniqueIds(accounts, "accounts");
  const categoryIds = uniqueIds(categories, "categories");
  const transactionIds = uniqueIds(transactions, "transactions");
  const budgetIds = uniqueIds(budgets, "budgets");

  uniqueIds(savingsGoals, "savings_goals");
  uniqueIds(reminders, "bill_reminders");
  uniqueIds(inbox, "notification_inbox");
  uniqueIds(alertHistory, "budget_alert_history");

  for (const account of accounts) {
    requiredString(account, "name", "accounts");
    requiredString(account, "type", "accounts");
    requiredString(account, "color", "accounts");
    requiredString(account, "icon", "accounts");
    integer(account, "openingBalance", "accounts", Number.MIN_SAFE_INTEGER);
    integer(account, "currentBalance", "accounts", Number.MIN_SAFE_INTEGER);
    integer(account, "version", "accounts", 1);
    flag(account, "isArchived", "accounts");
    flag(account, "showOnHome", "accounts");
    flag(account, "showInAccountList", "accounts");
    flag(account, "showInTransactionHistory", "accounts");
    flag(account, "showInReports", "accounts");
    if (!["full", "income_only", "disabled"].includes(String(account.transactionPermission))) {
      fail(`Account "${account.id}" has an invalid transaction permission.`);
    }
    requiredString(account, "createdAt", "accounts");
    requiredString(account, "updatedAt", "accounts");
    nullableString(account, "deletedAt", "accounts");
    nullableString(account, "institution", "accounts");
    nullableString(account, "accountNumberLastFour", "accounts");
  }

  for (const category of categories) {
    requiredString(category, "name", "categories");
    requiredString(category, "icon", "categories");
    requiredString(category, "color", "categories");

    if (category.type !== "income" && category.type !== "expense") {
      fail("A category has an invalid type.");
    }

    flag(category, "isArchived", "categories");
    integer(category, "version", "categories", 1);
    requiredString(category, "createdAt", "categories");
    requiredString(category, "updatedAt", "categories");
    nullableString(category, "deletedAt", "categories");
  }

  for (const transaction of transactions) {
    requiredString(transaction, "title", "transactions");
    requiredString(transaction, "paymentMethod", "transactions");

    if (
      transaction.type !== "income" &&
      transaction.type !== "expense" &&
      transaction.type !== "transfer"
    ) {
      fail("A transaction has an invalid type.");
    }

    integer(transaction, "amount", "transactions", 1);
    integer(transaction, "version", "transactions", 1);

    const accountId = requiredString(transaction, "accountId", "transactions");

    if (!accountIds.has(accountId)) {
      fail(`Transaction "${transaction.id}" references a missing account.`);
    }

    const destinationId = transaction.destinationAccountId;
    const categoryId = transaction.categoryId;

    nullableString(transaction, "description", "transactions");
    nullableString(transaction, "receiptUri", "transactions");
    nullableString(transaction, "recurringRuleId", "transactions");
    nullableString(transaction, "deletedAt", "transactions");

    if (transaction.type === "transfer") {
      if (
        typeof destinationId !== "string" ||
        !accountIds.has(destinationId) ||
        categoryId !== null
      ) {
        fail(`Transfer "${transaction.id}" has invalid account or category references.`);
      }

      if (destinationId === accountId) {
        fail(`Transfer "${transaction.id}" cannot transfer to the same account.`);
      }
    } else {
      if (destinationId !== null) {
        fail(`Non-transfer transaction "${transaction.id}" has a destination account.`);
      }

      if (categoryId !== null) {
        if (typeof categoryId !== "string" || !categoryIds.has(categoryId)) {
          fail(`Transaction "${transaction.id}" references a missing category.`);
        }

        const category = categories.find((item) => item.id === categoryId);

        if (category && category.type !== transaction.type) {
          fail(`Transaction "${transaction.id}" has a mismatched category type.`);
        }
      }
    }

    requiredString(transaction, "transactionDate", "transactions");
    requiredString(transaction, "createdAt", "transactions");
    requiredString(transaction, "updatedAt", "transactions");
    flag(transaction, "isRecurring", "transactions");
  }

  const budgetKeys = new Set<string>();

  for (const budget of budgets) {
    const categoryId = requiredString(budget, "categoryId", "budgets");
    const month = requiredString(budget, "month", "budgets");

    if (!categoryIds.has(categoryId)) {
      fail(`Budget "${budget.id}" references a missing category.`);
    }

    const budgetKey = `${categoryId}\0${month}`;

    if (budgetKeys.has(budgetKey)) {
      fail(`Duplicate budget for category "${categoryId}" and month "${month}".`);
    }

    budgetKeys.add(budgetKey);

    integer(budget, "limitAmount", "budgets", 1);
    requiredString(budget, "createdAt", "budgets");
    requiredString(budget, "updatedAt", "budgets");
  }

  for (const goal of savingsGoals) {
    requiredString(goal, "name", "savings_goals");
    integer(goal, "targetAmount", "savings_goals", 1);
    integer(goal, "savedAmount", "savings_goals");
    requiredString(goal, "createdAt", "savings_goals");
    requiredString(goal, "updatedAt", "savings_goals");
    nullableString(goal, "targetDate", "savings_goals");
  }

  if (preferences.length !== 1 || preferences[0].id !== 1) {
    fail("Backup must contain exactly one notification preferences record.");
  }

  for (const field of [
    "notificationsEnabled",
    "billRemindersEnabled",
    "budgetAlertsEnabled",
    "savingsRemindersEnabled",
    "recurringRemindersEnabled"
  ]) {
    flag(preferences[0], field, "notification_preferences");
  }

  for (const reminder of reminders) {
    requiredString(reminder, "title", "bill_reminders");
    integer(reminder, "amount", "bill_reminders");
    integer(reminder, "remindBeforeDays", "bill_reminders");
    integer(reminder, "version", "bill_reminders", 1);
    flag(reminder, "isEnabled", "bill_reminders");

    const frequency = String(reminder.repeatFrequency);
    const allowedFrequencies = [
      "once", "multiple", "daily", "weekly", "monthly", "yearly"
    ];

    if (!allowedFrequencies.includes(frequency)) {
      fail(`Reminder "${reminder.id}" has an invalid repeat frequency.`);
    }

    const requiresDueDate = frequency === "once" || frequency === "yearly";

    if (requiresDueDate) {
      if (
        typeof reminder.dueDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(reminder.dueDate) ||
        !validDate(`${reminder.dueDate}T00:00:00`)
      ) {
        fail(`Reminder "${reminder.id}" has an invalid due date.`);
      }
    } else if (reminder.dueDate !== null) {
      fail(`Reminder "${reminder.id}" must not have a fixed due date.`);
    }

    if (
      typeof reminder.reminderTime !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(reminder.reminderTime)
    ) {
      fail(`Reminder "${reminder.id}" has an invalid reminder time.`);
    }

    nullableString(reminder, "selectedDates", "bill_reminders");
    nullableString(reminder, "selectedWeekdays", "bill_reminders");
    nullableString(reminder, "selectedMonthDays", "bill_reminders");

    let selectedDates: unknown[] = [];
    let selectedWeekdays: unknown[] = [];
    let selectedMonthDays: unknown[] = [];

    try {
      selectedDates = reminder.selectedDates === null
        ? []
        : JSON.parse(String(reminder.selectedDates));
      selectedWeekdays = reminder.selectedWeekdays === null
        ? []
        : JSON.parse(String(reminder.selectedWeekdays));
      selectedMonthDays = reminder.selectedMonthDays === null
        ? []
        : JSON.parse(String(reminder.selectedMonthDays));
    } catch {
      fail(`Reminder "${reminder.id}" has invalid schedule data.`);
    }

    if (
      !Array.isArray(selectedDates) ||
      !Array.isArray(selectedWeekdays) ||
      !Array.isArray(selectedMonthDays)
    ) {
      fail(`Reminder "${reminder.id}" has invalid schedule data.`);
    }

    if (selectedDates.some(date =>
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !validDate(`${date}T00:00:00`)
    )) {
      fail(`Reminder "${reminder.id}" has invalid selected dates.`);
    }

    if (selectedWeekdays.some(day =>
      !Number.isInteger(day) || Number(day) < 0 || Number(day) > 6
    )) {
      fail(`Reminder "${reminder.id}" has invalid selected weekdays.`);
    }

    if (selectedMonthDays.some(day =>
      !Number.isInteger(day) || Number(day) < 1 || Number(day) > 31
    )) {
      fail(`Reminder "${reminder.id}" has invalid selected month days.`);
    }

    if (frequency === "multiple" && selectedDates.length === 0) {
      fail(`Reminder "${reminder.id}" must have at least one selected date.`);
    }

    if (frequency === "weekly" && selectedWeekdays.length === 0) {
      fail(`Reminder "${reminder.id}" must have at least one selected weekday.`);
    }

    if (frequency === "monthly" && selectedMonthDays.length === 0) {
      fail(`Reminder "${reminder.id}" must have at least one selected month day.`);
    }

    nullableString(reminder, "scheduledNotificationId", "bill_reminders");
    nullableString(reminder, "lastNotifiedAt", "bill_reminders");
    nullableString(reminder, "deletedAt", "bill_reminders");
  }

  for (const item of inbox) {
    requiredString(item, "type", "notification_inbox");
    requiredString(item, "title", "notification_inbox");
    requiredString(item, "body", "notification_inbox");
    requiredString(item, "scheduledFor", "notification_inbox");

    if (!["scheduled", "delivered", "cancelled", "missed"].includes(String(item.status))) {
      fail(`Inbox item "${item.id}" has an invalid status.`);
    }

    nullableString(item, "notificationId", "notification_inbox");
    nullableString(item, "data", "notification_inbox");
    nullableString(item, "deliveredAt", "notification_inbox");
    nullableString(item, "readAt", "notification_inbox");

    if (typeof item.data === "string") {
      try {
        JSON.parse(item.data);
      } catch {
        fail(`Inbox item "${item.id}" contains invalid JSON data.`);
      }
    }
  }

  for (const alert of alertHistory) {
    const budgetId = requiredString(alert, "budgetId", "budget_alert_history");

    if (!budgetIds.has(budgetId)) {
      fail(`Budget alert "${alert.id}" references a missing budget.`);
    }

    if (![80, 90, 100].includes(Number(alert.threshold))) {
      fail(`Budget alert "${alert.id}" has an invalid threshold.`);
    }

    requiredString(alert, "month", "budget_alert_history");
    requiredString(alert, "createdAt", "budget_alert_history");
  }

  void transactionIds;
}

export function validateBackupPayload(value: unknown): asserts value is BackupPayload {
  if (!isRecord(value)) {
    fail("Backup payload must be a JSON object.");
  }

  if (value.app !== "PaisaKeeper") {
    fail("This backup does not belong to PaisaKeeper.");
  }

  if (value.backupFormatVersion !== BACKUP_FORMAT_VERSION) {
    fail("Unsupported backup format version.");
  }

  if (value.databaseVersion !== DATABASE_VERSION) {
    fail(`Backup migration did not produce database version ${DATABASE_VERSION}.`);
  }

  if (
    typeof value.appVersion !== "string" ||
    typeof value.createdAt !== "string" ||
    !validDate(value.createdAt)
  ) {
    fail("Backup metadata is invalid.");
  }

  if (!isRecord(value.data)) {
    fail("Backup data section is missing.");
  }

  validateBackupData(value.data);
}

export function parseAndValidateBackup(json: string): BackupPayload {
  let parsed: unknown;

  try {
    parsed = JSON.parse(json);
  } catch {
    fail("Backup content is not valid JSON.");
  }

  if (!isRecord(parsed)) {
    fail("Backup payload must be a JSON object.");
  }

  if (parsed.app !== "PaisaKeeper") {
    fail("This backup does not belong to PaisaKeeper.");
  }

  if (parsed.backupFormatVersion !== BACKUP_FORMAT_VERSION) {
    fail("Unsupported backup format version.");
  }

  migrateBackupToCurrent(parsed);

  validateBackupPayload(parsed);
  return parsed;
}
