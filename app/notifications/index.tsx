import { useCallback, useEffect, useState } from "react";
import {
  ScrollView, StyleSheet, Text, TouchableOpacity, View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Bell, CheckCheck, Clock, CircleCheck, ClockAlert } from "lucide-react-native";
import { AppHeader } from "@/components/common/AppHeader";
import { useTheme } from "@/hooks/useTheme";
import { notificationInboxRepository } from "@/features/notifications/notification-inbox.repository";
import type { InboxNotification } from "@/features/notifications/notification-inbox.types";

type Filter = "all" | "unread" | "upcoming" | "missed";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString([], {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function getCategory(type: string): string {
  if (type === "bill") return "Bill reminder";
  if (type === "budget") return "Budget alert";
  if (type === "savings") return "Savings reminder";
  if (type === "recurring") return "Recurring transaction";
  return "Notification";
}

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [items, setItems] = useState<InboxNotification[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setItems(await notificationInboxRepository.getAll());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function markRead(item: InboxNotification) {
    if (item.status !== "delivered" || item.readAt) return;
    await notificationInboxRepository.markRead(item.id);
    await load();
  }

  async function markAllRead() {
    await notificationInboxRepository.markAllRead();
    await load();
  }

  const unreadCount = items.filter(
    (item) => item.status === "delivered" && !item.readAt
  ).length;

  const filteredItems = items.filter((item) => {
    if (filter === "unread") {
      return item.status === "delivered" && !item.readAt;
    }
    if (filter === "upcoming") return item.status === "scheduled" && item.type !== "budget";
    if (filter === "missed") return item.status === "missed";
    return true;
  });

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.container}>
        <AppHeader title="Notifications" subtitle="Your reminders and alerts in one place." showBack right={<Bell size={22} color={colors.primary} />} /><View style={styles.summary}>
          <View>
            <Text style={styles.summaryValue}>{unreadCount}</Text>
            <Text style={styles.summaryLabel}>Unread notifications</Text>
          </View>
          {unreadCount > 0 && (
            <TouchableOpacity onPress={markAllRead} style={styles.markAllButton}>
              <CheckCheck size={16} color={colors.primary} />
              <Text style={styles.markAllText}>Mark all read</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.filters}>
          {([
            ["all", "All"],
            ["unread", "Unread"],
            ["upcoming", "Upcoming"],
            ["missed", "Missed"]
          ] as const).map(([value, label]) => (
            <TouchableOpacity
              key={value}
              onPress={() => setFilter(value)}
              style={[styles.filterButton, filter === value && styles.filterSelected]}
            >
              <Text style={[styles.filterText, filter === value && styles.filterTextSelected]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Loading notifications...</Text>
          </View>
        ) : filteredItems.length === 0 ? (
          <View style={styles.emptyCard}>
            <Bell size={28} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>Nothing here yet</Text>
            <Text style={styles.emptyText}>
              {filter === "upcoming"
                ? "Your upcoming reminders will appear here."
                : filter === "unread"
                  ? "You are all caught up."
                  : filter === "missed"
                    ? "No reminders with unconfirmed delivery."
                    : "Your notifications will appear here."}
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filteredItems.map((item) => {
              const isUpcoming = item.status === "scheduled" && item.type !== "budget";
              const isPendingConfirmation = item.status === "scheduled" && item.type === "budget";
              const isMissed = item.status === "missed";
              const isUnread = item.status === "delivered" && !item.readAt;

              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.8}
                  onPress={() => markRead(item)}
                  style={[styles.notificationCard, isUnread && styles.unreadCard]}
                >
                  <View style={styles.notificationIcon}>
                    {isUpcoming
                      ? <Clock size={19} color={colors.primary} />
                      : isMissed
                        ? <ClockAlert size={19} color={colors.textMuted} />
                        : <CircleCheck size={19} color={colors.primary} />}
                  </View>
                  <View style={styles.notificationContent}>
                    <View style={styles.notificationHeading}>
                      <Text style={styles.category}>{getCategory(item.type)}</Text>
                      {isUnread && <View style={styles.unreadDot} />}
                    </View>
                    <Text style={styles.notificationTitle}>{item.title}</Text>
                    <Text style={styles.notificationBody}>{item.body}</Text>
                    <Text style={styles.dateText}>
                      {isUpcoming
                        ? `Scheduled · ${formatDate(item.scheduledFor)}`
                        : isPendingConfirmation
                          ? `Sent · Delivery not confirmed`
                          : isMissed
                            ? `Missed · Delivery not confirmed`
                            : `Received · ${formatDate(item.deliveredAt ?? item.scheduledFor)}`}
                    </Text>
                    {isUnread && <Text style={styles.unreadLabel}>Tap to mark as read</Text>}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(colors: Record<string, string>) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { padding: 20, paddingBottom: 36, gap: 18 },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    headerText: { flex: 1, gap: 5 },
    title: { fontSize: 28, fontWeight: "800", color: colors.text },
    subtitle: { color: colors.textSecondary },
    headerIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center" },
    summary: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    summaryValue: { color: colors.text, fontSize: 24, fontWeight: "800" },
    summaryLabel: { color: colors.textSecondary, fontSize: 12 },
    markAllButton: { flexDirection: "row", alignItems: "center", gap: 6 },
    markAllText: { color: colors.primary, fontWeight: "700", fontSize: 12 },
    filters: { flexDirection: "row", gap: 8 },
    filterButton: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12, backgroundColor: colors.surfaceSecondary },
    filterSelected: { backgroundColor: colors.primary },
    filterText: { color: colors.textSecondary, fontSize: 13, fontWeight: "600" },
    filterTextSelected: { color: colors.white },
    list: { gap: 10 },
    notificationCard: { flexDirection: "row", gap: 12, padding: 15, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
    unreadCard: { borderColor: colors.primary },
    notificationIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.surfaceSecondary, alignItems: "center", justifyContent: "center" },
    notificationContent: { flex: 1, gap: 5 },
    notificationHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    category: { color: colors.primary, fontSize: 11, fontWeight: "700" },
    unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
    notificationTitle: { color: colors.text, fontWeight: "700", fontSize: 15 },
    notificationBody: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
    dateText: { color: colors.textMuted, fontSize: 11, marginTop: 3 },
    unreadLabel: { color: colors.primary, fontSize: 11, fontWeight: "600" },
    emptyCard: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 28, alignItems: "center", gap: 10 },
    emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
    emptyText: { color: colors.textSecondary, fontSize: 13, textAlign: "center" }
  });
}
