
import { useEffect, useState } from "react";
import {
  Alert, Modal, Platform, ScrollView, StyleSheet, Text,
  TextInput, TouchableOpacity, View
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import { useTheme } from "@/hooks/useTheme";
import { billReminderRepository } from "@/features/notifications/bill-reminder.repository";
import { scheduleBillReminder, cancelBillReminder } from "@/features/notifications/bill-reminder.utils";
import type { BillReminder, RepeatFrequency } from "@/features/notifications/bill-reminder.types";
import { CalendarClock } from "lucide-react-native";

type ReminderFormErrors = {
  title?: string;
  amount?: string;
  dueDate?: string;
  time?: string;
  beforeDays?: string;
};

const frequencies: { label: string; value: RepeatFrequency }[] = [
  { label: "Once", value: "once" },
  { label: "Daily", value: "daily" },
  { label: "Weekly", value: "weekly" },
  { label: "Monthly", value: "monthly" },
  { label: "Yearly", value: "yearly" }
];

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function parseDate(date: string, time: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes);
}

export default function RemindersScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [items, setItems] = useState<BillReminder[]>([]);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(() => formatDate(new Date()));
  const [time, setTime] = useState("09:00");
  const [beforeDays, setBeforeDays] = useState("1");
  const [frequency, setFrequency] = useState<RepeatFrequency>("once");
  const [saving, setSaving] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerMode, setPickerMode] = useState<"date" | "time">("date");
  const [pickerValue, setPickerValue] = useState(() => new Date());
  const [errors, setErrors] = useState<ReminderFormErrors>({});

  function clearError(field: keyof ReminderFormErrors) {
  setErrors((previous) => ({
    ...previous,
    [field]: undefined
  }));
}

  async function load() {
    setItems(await billReminderRepository.getAll());
  }

  useEffect(() => {
    load();
  }, []);

  function openForm() {
    setTitle("");
    setAmount("");
    setDueDate(formatDate(new Date()));
    setTime("09:00");
    setBeforeDays("1");
    setFrequency("once");
    setFormVisible(true);
    setErrors({});
  }

  function openPicker(mode: "date" | "time") {
    setPickerMode(mode);
    setPickerValue(parseDate(dueDate, time));
    setPickerVisible(true);
  }

  function handlePickerChange(_: unknown, selectedDate?: Date) {
    if (selectedDate) {
      setPickerValue(selectedDate);
      if (pickerMode === "date") {
        setDueDate(formatDate(selectedDate));
        clearError("dueDate");
      } else {
        setTime(formatTime(selectedDate));
        clearError("time");
      }
    }
    if (Platform.OS !== "ios") setPickerVisible(false);
  }

async function addReminder() {
  const nextErrors: ReminderFormErrors = {};
  const value = Number(amount);
  const days = Number(beforeDays);
  const parsedDueDate = parseDate(dueDate, time);

  if (!title.trim()) {
    nextErrors.title = "Enter a bill name.";
  }

  if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
    nextErrors.amount = "Enter a valid amount greater than zero.";
  } else if (!Number.isSafeInteger(Math.round(value * 100))) {
    nextErrors.amount = "Amount is too large.";
  }

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
    Number.isNaN(parsedDueDate.getTime()) ||
    formatDate(parsedDueDate) !== dueDate
  ) {
    nextErrors.dueDate = "Choose a valid due date.";
  }

  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    nextErrors.time = "Choose a valid reminder time.";
  }

  if (
    !beforeDays.trim() ||
    !Number.isInteger(days) ||
    days < 0 ||
    days > 365
  ) {
    nextErrors.beforeDays = "Enter a number between 0 and 365.";
  }

  if (Object.keys(nextErrors).length > 0) {
    setErrors(nextErrors);
    return;
  }

  const notificationDate = new Date(parsedDueDate);
  notificationDate.setDate(notificationDate.getDate() - days);

  if (notificationDate.getTime() <= Date.now()) {
    setErrors({
      dueDate: "Reminder date and time must be in the future. Reduce reminder days or choose a later date."
    });
    return;
  }

  setErrors({});
  setSaving(true);

  try {
    let id: string;

    try {
      id = await billReminderRepository.create({
        title: title.trim(),
        amount: Math.round(value * 100),
        dueDate,
        reminderTime: time,
        remindBeforeDays: days,
        repeatFrequency: frequency
      });
    } catch (error) {
      Alert.alert(
        "Unable to save reminder",
        error instanceof Error ? error.message : "Please try again."
      );
      return;
    }

    let schedulingError: unknown = null;

    try {
      const reminder = await billReminderRepository.getById(id);
      if (!reminder) {
        throw new Error("Unable to load the saved reminder for scheduling.");
      }
      await scheduleBillReminder(reminder);
    } catch (error) {
      schedulingError = error;
    }

    setFormVisible(false);
    await load();

    if (schedulingError) {
      Alert.alert(
        "Reminder saved, but notification setup failed",
        schedulingError instanceof Error
          ? schedulingError.message
          : "Please check notification permissions."
      );
    } else {
      Alert.alert("Saved", "Bill reminder has been created.");
    }
  } finally {
    setSaving(false);
  }
}


  async function toggleReminder(item: BillReminder) {
    try {
      if (item.isEnabled) {
        await cancelBillReminder(item);
        await billReminderRepository.setEnabled(item.id, false);
      } else {
        await billReminderRepository.setEnabled(item.id, true);
        const updated = await billReminderRepository.getById(item.id);
        if (updated) await scheduleBillReminder(updated);
      }
      await load();
    } catch (error) {
      Alert.alert("Notification error", error instanceof Error ? error.message : "Please try again.");
    }
  }

  function removeReminder(item: BillReminder) {
    Alert.alert("Delete reminder", `Delete "${item.title}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await cancelBillReminder(item);
            await billReminderRepository.delete(item.id);
            await load();
          } catch {
            Alert.alert("Error", "Could not delete this reminder.");
          }
        }
      }
    ]);
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView
        style={styles.listScroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <AppHeader title="Bill Reminders" subtitle="Keep track of upcoming payments." showBack />

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Your reminders</Text>
          <Text style={styles.summaryCount}>{items.length}</Text>
          <Text style={styles.summaryHint}>
            {items.filter((item) => item.isEnabled).length} active reminders
          </Text>
        </View>

        {items.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconContainer}>
                <CalendarClock size={32} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No reminders yet</Text>
            <Text style={styles.empty}>
              Add your first bill reminder to stay on top of upcoming payments.
            </Text>
          </View>
        ) : (
          <View style={styles.listSection}>
            {items.map((item) => (
              <View key={item.id} style={styles.card}>
                <View style={styles.itemHeader}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemTitle}>{item.title}</Text>
                    <Text style={styles.amountText}>
                      ₹{(item.amount / 100).toFixed(2)}
                    </Text>
                    <Text style={styles.muted}>Due: {item.dueDate}</Text>
                    <Text style={styles.muted}>
                      {item.reminderTime} · {item.repeatFrequency}
                    </Text>
                  </View>
                  <View style={styles.actions}>
                    <TouchableOpacity
                      onPress={() => toggleReminder(item)}
                      style={[
                        styles.statusButton,
                        item.isEnabled && styles.statusEnabled
                      ]}
                    >
                      <Text style={[
                        styles.statusText,
                        item.isEnabled && styles.statusTextEnabled
                      ]}>
                        {item.isEnabled ? "Active" : "Paused"}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => removeReminder(item)}
                      style={styles.deleteButton}
                    >
                      <Text style={styles.delete}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          onPress={openForm}
          activeOpacity={0.85}
          style={styles.ctaButton}
        >
          <Text style={styles.ctaIcon}>＋</Text>
          <Text style={styles.ctaText}>Add Bill Reminder</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={formVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
  if (!saving) setFormVisible(false);
}}
      >
        <View style={styles.formBackdrop}>
          <View style={styles.formSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.formHeader}>
              <View style={styles.formHeaderInfo}>
                <Text style={styles.formTitle}>New bill reminder</Text>
                <Text style={styles.formSubtitle}>
                  Set up a reminder for your upcoming payment.
                </Text>
              </View>
              <TouchableOpacity
                disabled={saving}
                onPress={() => setFormVisible(false)}
                style={styles.closeButton}
              >
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.formScroll}
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.label}>Bill name</Text>
<TextInput
  value={title}
  onChangeText={(value) => {
    setTitle(value);
    clearError("title");
  }}
  placeholder="e.g. Electricity bill"
  placeholderTextColor={colors.textMuted}
  style={[styles.input, errors.title && styles.inputError]}
/>
<FormError message={errors.title} style={styles.errorText} />

              <Text style={styles.label}>Amount (₹)</Text>
<TextInput
  value={amount}
  onChangeText={(value) => {
    setAmount(value);
    clearError("amount");
  }}
  placeholder="Enter amount"
  placeholderTextColor={colors.textMuted}
  keyboardType="decimal-pad"
  style={[styles.input, errors.amount && styles.inputError]}
/>
<FormError message={errors.amount} style={styles.errorText} />

              <Text style={styles.label}>Due date</Text>
              <TouchableOpacity
                onPress={() => openPicker("date")}
                style={[styles.pickerButton,  errors.dueDate && styles.inputError]}
              >
                <Text style={styles.pickerText}>{dueDate}</Text>
                <Text style={styles.pickerHint}>Choose date ›</Text>
              </TouchableOpacity>
              <FormError message={errors.dueDate} style={styles.errorText} />

              <Text style={styles.label}>Reminder time</Text>
              <TouchableOpacity
                onPress={() => openPicker("time")}
                style={[styles.pickerButton, errors.time && styles.inputError]}
              >
                <Text style={styles.pickerText}>{time}</Text>
                <Text style={styles.pickerHint}>Choose time ›</Text>
              </TouchableOpacity>
              <FormError message={errors.time} style={styles.errorText} />

              <Text style={styles.label}>Remind before (days)</Text>
              <TextInput
                value={beforeDays}
                onChangeText={(value) => {
                  setBeforeDays(value);
                  clearError("beforeDays");
                }}
                placeholder="1"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                style={[styles.input, errors.beforeDays && styles.inputError]}
              />
              <FormError message={errors.beforeDays} style={styles.errorText} />

              <Text style={styles.label}>Repeat frequency</Text>
              <View style={styles.frequencyRow}>
                {frequencies.map((item) => (
                  <TouchableOpacity
                    key={item.value}
                    onPress={() => setFrequency(item.value)}
                    style={[
                      styles.frequency,
                      frequency === item.value && styles.frequencySelected
                    ]}
                  >
                    <Text style={[
                      styles.frequencyText,
                      frequency === item.value && styles.frequencyTextSelected
                    ]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <View style={styles.formFooter}>
              <TouchableOpacity
                disabled={saving}
                onPress={() => setFormVisible(false)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={saving}
                onPress={addReminder}
                style={[styles.saveButton, saving && styles.disabled]}
              >
                <Text style={styles.saveText}>
                  {saving ? "Saving..." : "Save Reminder"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={pickerVisible && Platform.OS === "ios"}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.pickerModal}>
            <Text style={styles.sectionTitle}>
              {pickerMode === "date" ? "Select due date" : "Select reminder time"}
            </Text>
            <DateTimePicker
              value={pickerValue}
              mode={pickerMode}
              display="spinner"
              onChange={handlePickerChange}
              themeVariant={colors.background === "#000000" ? "dark" : "light"}
            />
            <TouchableOpacity
              onPress={() => setPickerVisible(false)}
              style={styles.saveButton}
            >
              <Text style={styles.saveText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {pickerVisible && Platform.OS !== "ios" && (
        <DateTimePicker
          value={pickerValue}
          mode={pickerMode}
          display="default"
          onChange={handlePickerChange}
        />
      )}
    </SafeAreaView>
  );
}

function FormError({
  message,
  style
}: {
  message?: string;
  style: { color: string; fontSize: number; marginTop: number };
}) {
  if (!message) return null;
  return <Text style={style}>{message}</Text>;
}

function createStyles(colors: Record<string, string>) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background
    },
    listScroll: {
      flex: 1
    },
    container: {
      padding: 20,
      paddingBottom: 24,
      gap: 14
    },
    title: {
      fontSize: 28,
      fontWeight: "800",
      color: colors.text
    },
    subtitle: {
      color: colors.textSecondary,
      marginTop: -8
    },
    summaryCard: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 18,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 5
    },
    summaryLabel: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: "600"
    },
    summaryCount: {
      color: colors.text,
      fontSize: 30,
      fontWeight: "800"
    },
    summaryHint: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "600"
    },
    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 26,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      gap: 10
    },
    emptyIcon: {
      fontSize: 34
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "700"
    },
    empty: {
      color: colors.textSecondary,
      textAlign: "center",
      lineHeight: 20,
      fontSize: 13
    },
    listSection: {
      gap: 12
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12
    },
    itemHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 12
    },
    itemInfo: {
      flex: 1,
      minWidth: 0,
      gap: 6
    },
    itemTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: "700"
    },
    amountText: {
      color: colors.primary,
      fontSize: 17,
      fontWeight: "800"
    },
    muted: {
      color: colors.textSecondary,
      fontSize: 12
    },
    actions: {
      gap: 12,
      alignItems: "flex-end"
    },
    statusButton: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 10,
      backgroundColor: colors.surfaceSecondary
    },
    statusEnabled: {
      backgroundColor: colors.primary + "18"
    },
    statusText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: "700"
    },
    statusTextEnabled: {
      color: colors.primary
    },
    deleteButton: {
      paddingVertical: 5,
      paddingHorizontal: 8
    },
    delete: {
      color: colors.expense,
      fontSize: 12,
      fontWeight: "600"
    },
    bottomBar: {
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 10,
      backgroundColor: colors.background,
      borderTopWidth: 1,
      borderTopColor: colors.border
    },
    ctaButton: {
      backgroundColor: colors.primary,
      paddingVertical: 16,
      paddingHorizontal: 18,
      borderRadius: 15,
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "row",
      gap: 9
    },
    ctaIcon: {
      color: colors.white,
      fontSize: 21,
      fontWeight: "600"
    },
    ctaText: {
      color: colors.white,
      fontSize: 15,
      fontWeight: "700"
    },
    formBackdrop: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.55)",
      justifyContent: "flex-end"
    },
    formSheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: 26,
      borderTopRightRadius: 26,
      paddingTop: 10,
      paddingBottom: 24,
      maxHeight: "92%"
    },
    sheetHandle: {
      width: 42,
      height: 5,
      borderRadius: 5,
      backgroundColor: colors.border,
      alignSelf: "center",
      marginBottom: 18
    },
    formHeader: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingBottom: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border
    },
    formHeaderInfo: {
      flex: 1,
      gap: 5
    },
    formTitle: {
      color: colors.text,
      fontSize: 21,
      fontWeight: "800"
    },
    formSubtitle: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 18
    },
    closeButton: {
      width: 34,
      height: 34,
      borderRadius: 12,
      backgroundColor: colors.surfaceSecondary,
      alignItems: "center",
      justifyContent: "center"
    },
    closeText: {
      color: colors.text,
      fontSize: 15,
      fontWeight: "700"
    },
    formScroll: {
      flexShrink: 1
    },
    formContent: {
      paddingHorizontal: 20,
      paddingTop: 18,
      paddingBottom: 20,
      gap: 11
    },
    label: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "700",
      marginTop: 3
    },
    input: {
      backgroundColor: colors.surface,
      color: colors.text,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 13,
      borderWidth: 1,
      borderColor: colors.border,
      fontSize: 14
    },
    pickerButton: {
      backgroundColor: colors.surface,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 15,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center"
    },
    pickerText: {
      color: colors.text,
      fontWeight: "600",
      fontSize: 14
    },
    pickerHint: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "600"
    },
    emptyIconContainer: {
  width: 64,
  height: 64,
  borderRadius: 20,
  backgroundColor: colors.primary + "15",
  alignItems: "center",
  justifyContent: "center",
  marginBottom: 12
},
    frequencyRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8
    },
    frequency: {
      paddingHorizontal: 13,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border
    },
    frequencySelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary
    },
    frequencyText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: "600"
    },
    frequencyTextSelected: {
      color: colors.white
    },
    formFooter: {
      flexDirection: "row",
      paddingHorizontal: 20,
      paddingTop: 14,
      gap: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border
    },
    cancelButton: {
      flex: 1,
      padding: 15,
      borderRadius: 12,
      alignItems: "center",
      backgroundColor: colors.surfaceSecondary
    },
    cancelText: {
      color: colors.text,
      fontWeight: "700"
    },
    saveButton: {
      flex: 1.5,
      backgroundColor: colors.primary,
      padding: 15,
      borderRadius: 12,
      alignItems: "center"
    },
    saveText: {
      color: colors.white,
      fontWeight: "700"
    },
    disabled: {
      opacity: 0.6
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.45)",
      justifyContent: "center",
      padding: 20
    },
    pickerModal: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 18,
      gap: 12
    },
    sectionTitle: {
      fontSize: 17,
      fontWeight: "700",
      color: colors.text
    },
    errorText: {
  color: colors.expense,
  fontSize: 12,
  marginTop: -5
},
inputError: {
  borderColor: colors.expense
},

  });
}
