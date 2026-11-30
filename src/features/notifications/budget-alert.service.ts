import { getDatabase } from "@/database/client";
import { financeRepository } from "@/features/finance/finance.repository";
import { notificationInboxRepository } from "./notification-inbox.repository";
import { notificationPreferencesRepository } from "./notification-preferences.repository";
import { sendLocalNotificationNow } from "./notification.service";
import { EXPENSE_CATEGORIES } from "@/constants/categories";

const THRESHOLDS = [80, 90, 100] as const;

let evaluationPromise: Promise<void> | null = null;

function getLocalMonthKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function getAlertContent(threshold: number, categoryName: string) {
  if (threshold === 100) {
    return {
      title: "Budget limit reached",
      body: `You've reached or exceeded your ${categoryName} budget.`
    };
  }

  if (threshold === 90) {
    return {
      title: "Budget almost exhausted",
      body: `You've used 90% of your ${categoryName} budget.`
    };
  }

  return {
    title: "Budget warning",
    body: `You've used 80% of your ${categoryName} budget.`
  };
}

async function evaluate(): Promise<void> {
  const preferences = await notificationPreferencesRepository.get();

  if (!preferences.notificationsEnabled || !preferences.budgetAlertsEnabled) {
    return;
  }

  const month = getLocalMonthKey(new Date());
  const budgets = await financeRepository.getBudgets(month);
  const db = await getDatabase();

  for (const budget of budgets) {
    const spentRow = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM transactions
       WHERE type = 'expense'
       AND deletedAt IS NULL
       AND categoryId = ?
       AND substr(transactionDate, 1, 7) = ?`,
      budget.categoryId,
      month
    );

    const spent = spentRow?.total ?? 0;
    const percentage = (spent / budget.limitAmount) * 100;

    const history = await db.getAllAsync<{ threshold: number }>(
      `SELECT threshold FROM budget_alert_history
       WHERE budgetId = ? AND month = ?`,
      budget.id,
      month
    );

    const sentThresholds = new Set(history.map((item) => item.threshold));

    const reachedThreshold = [...THRESHOLDS]
      .reverse()
      .find((threshold) => percentage >= threshold && !sentThresholds.has(threshold));

    if (!reachedThreshold) continue;

    const newThresholds = THRESHOLDS.filter(
      (threshold) =>
        threshold <= reachedThreshold && !sentThresholds.has(threshold)
    );

    const createdAt = new Date().toISOString();

    await db.withTransactionAsync(async () => {
      for (const threshold of newThresholds) {
        await db.runAsync(
          `INSERT OR IGNORE INTO budget_alert_history
           (id, budgetId, month, threshold, createdAt)
           VALUES (?, ?, ?, ?, ?)`,
          `${budget.id}_${month}_${threshold}`,
          budget.id,
          month,
          threshold,
          createdAt
        );
      }
    });

    const categoryName =
      EXPENSE_CATEGORIES.find((category) => category.id === budget.categoryId)?.name ??
      budget.categoryId;

    const content = getAlertContent(reachedThreshold, categoryName);
    let notificationId: string;

    try {
      notificationId = await sendLocalNotificationNow({
        ...content,
        data: {
          type: "budget",
          budgetId: budget.id,
          month,
          threshold: String(reachedThreshold)
        }
      });
    } catch {
      await db.withTransactionAsync(async () => {
        for (const threshold of newThresholds) {
          await db.runAsync(
            `DELETE FROM budget_alert_history
             WHERE budgetId = ? AND month = ? AND threshold = ?`,
            budget.id,
            month,
            threshold
          );
        }
      });
      continue;
    }

    try {
      await notificationInboxRepository.createScheduled({
        notificationId,
        type: "budget",
        title: content.title,
        body: content.body,
        data: {
          budgetId: budget.id,
          month,
          threshold: String(reachedThreshold)
        },
        scheduledFor: new Date()
      });
    } catch {
      // Keep the alert history to avoid sending duplicate OS notifications.
    }
  }
}

export async function evaluateBudgetAlerts(): Promise<void> {
  if (evaluationPromise) return evaluationPromise;

  evaluationPromise = evaluate().finally(() => {
    evaluationPromise = null;
  });

  return evaluationPromise;
}


