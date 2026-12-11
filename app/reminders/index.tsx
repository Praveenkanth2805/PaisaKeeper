
import { useEffect, useState } from "react";
import {
  Alert, Modal, Platform, ScrollView, StyleSheet, Text,
  TextInput, TouchableOpacity, View
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { useTheme } from "@/hooks/useTheme";
import { billReminderRepository } from "@/features/notifications/bill-reminder.repository";
import { withBillReminderLock } from "@/features/notifications/bill-reminder.utils";
import type { BillReminder, RepeatFrequency } from "@/features/notifications/bill-reminder.types";
import {
  CalendarClock,
  X,
  MoreVertical,
  Plus,
  Pencil,
  Pause,
  Play,
  Trash2,
  CalendarDays, Clock
} from "lucide-react-native";

type ReminderFormErrors = {
  title?: string;
  amount?: string;
  dueDate?: string;
  time?: string;
  beforeDays?: string;
};

const frequencies: { label: string; value: RepeatFrequency }[] = [
  { label: "One-time", value: "once" },
  { label: "Multiple dates", value: "multiple" },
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

function formatDisplayDate(value: string): string {
  const [year, month, day] = value.split("-");
  return `${day}-${month}-${year}`;
}

function formatDisplayTime(value: string): string {
  const [hours, minutes] = value.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  });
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
  const [editingReminder, setEditingReminder] = useState<BillReminder | null>(null);
  const [selectedActionReminder, setSelectedActionReminder] = useState<BillReminder | null>(null);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(() => formatDate(new Date()));
  const [time, setTime] = useState(() => formatTime(new Date()));
  const [beforeDays, setBeforeDays] = useState("0");
  const [frequency, setFrequency] = useState<RepeatFrequency>("once");
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([]);
  const [selectedMonthDays, setSelectedMonthDays] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerMode, setPickerMode] = useState<"date" | "time">("date");
  const [pickerValue, setPickerValue] = useState(() => new Date());
  const [errors, setErrors] = useState<ReminderFormErrors>({});
  const [feedback, setFeedback] = useState<{
    type: "success" | "warning";
    message: string;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BillReminder | null>(null);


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
    setEditingReminder(null);
    setTitle("");
    setAmount("");
    setDueDate(formatDate(new Date()));
    setTime(formatTime(new Date()));
    setBeforeDays("0");
    setFrequency("once");
    setSelectedDates([]);
    setSelectedWeekdays([]);
    setSelectedMonthDays([]);
    setFormVisible(true);
    setErrors({});
    setFeedback(null);
  }

  function openEditForm(item: BillReminder) {
    setEditingReminder(item);
    setTitle(item.title);
    setAmount((item.amount / 100).toString());
    setDueDate(item.dueDate ?? formatDate(new Date()));
    setTime(item.reminderTime);
    setBeforeDays(String(item.remindBeforeDays));
    setFrequency(item.repeatFrequency);
    setSelectedDates(item.selectedDates);
    setSelectedWeekdays(item.selectedWeekdays);
    setSelectedMonthDays(item.selectedMonthDays);
    setErrors({});
    setFeedback(null);
    setFormVisible(true);
  }

  function openPicker(mode: "date" | "time") {
    setPickerMode(mode);
    setPickerValue(parseDate(dueDate, time));
    setPickerVisible(true);
  }

  function handlePickerChange(_: unknown, selectedDate?: Date) {
    if (selectedDate) {
      setPickerValue(selectedDate);

      if (pickerMode === "date" && frequency === "multiple") {
        const date = formatDate(selectedDate);
        setSelectedDates(previous =>
          previous.includes(date)
            ? previous
            : [...previous, date].sort()
        );
      } else if (pickerMode === "date") {
        setDueDate(formatDate(selectedDate));
      } else {
        setTime(formatTime(selectedDate));
      }

      const nextDate =
        pickerMode === "date" ? formatDate(selectedDate) : dueDate;
      const nextTime =
        pickerMode === "time" ? formatTime(selectedDate) : time;

      const selectedDateTime = parseDate(nextDate, nextTime);
      const isPastOrCurrent = selectedDateTime.getTime() <= Date.now();

      if (frequency !== "multiple") {
        setErrors(previous => ({
          ...previous,
          dueDate: isPastOrCurrent && pickerMode === "date"
            ? "Choose a future date."
            : undefined,
          time: isPastOrCurrent && pickerMode === "time"
            ? "Choose a future time."
            : undefined
        }));
      }
    }

    if (Platform.OS !== "ios") setPickerVisible(false);
  }
async function addReminder() {
  const nextErrors: ReminderFormErrors = {};
  const value = Number(amount);

  const supportsDueDate = frequency === "once" || frequency === "yearly";
  const supportsAdvance = ["once", "multiple", "monthly", "yearly"].includes(frequency);
  const days = supportsAdvance ? Number(beforeDays) : 0;
  const parsedDueDate = parseDate(dueDate, time);

  if (!title.trim()) {
    nextErrors.title = "Enter a bill name.";
  }

  if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
    nextErrors.amount = "Enter a valid amount greater than zero.";
  } else if (!Number.isSafeInteger(Math.round(value * 100))) {
    nextErrors.amount = "Amount is too large.";
  }

  if (supportsDueDate) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
      Number.isNaN(parsedDueDate.getTime()) ||
      formatDate(parsedDueDate) !== dueDate
    ) {
      nextErrors.dueDate = "Choose a valid due date.";
    } else if (parsedDueDate.getTime() <= Date.now()) {
      nextErrors.dueDate = "Choose a future date and time.";
    }
  }

  if (frequency === "multiple") {
    if (selectedDates.length === 0) {
      nextErrors.dueDate = "Select at least one date.";
    } else if (selectedDates.some(date => {
      const dateTime = parseDate(date, time);
      return Number.isNaN(dateTime.getTime()) || dateTime.getTime() <= Date.now();
    })) {
      nextErrors.dueDate = "All selected dates must be in the future.";
    }
  }

  if (frequency === "weekly" && selectedWeekdays.length === 0) {
    nextErrors.dueDate = "Select at least one weekday.";
  }

  if (frequency === "monthly" && selectedMonthDays.length === 0) {
    nextErrors.dueDate = "Select at least one day of the month.";
  }

  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    nextErrors.time = "Choose a valid reminder time.";
  }

  if (
    supportsAdvance &&
    (
      !beforeDays.trim() ||
      !Number.isInteger(days) ||
      days < 0 ||
      days > 365
    )
  ) {
    nextErrors.beforeDays = "Enter a number between 0 and 365.";
  }

  if (Object.keys(nextErrors).length > 0) {
    setErrors(nextErrors);
    return;
  }

  setErrors({});
  setSaving(true);

    const input = {
      title: title.trim(),
      amount: Math.round(value * 100),
      dueDate: supportsDueDate ? dueDate : null,
      reminderTime: time,
      remindBeforeDays: days,
      repeatFrequency: frequency,
      selectedDates: frequency === "multiple" ? selectedDates : [],
      selectedWeekdays: frequency === "weekly" ? selectedWeekdays : [],
      selectedMonthDays: frequency === "monthly" ? selectedMonthDays : []
    };

    const currentEditing = editingReminder;
    let schedulingError: unknown = null;

    try {
      let id: string;

      if (currentEditing) {
        id = currentEditing.id;

        await withBillReminderLock(id, async ({ cancel, schedule }) => {
          const original = await billReminderRepository.getById(id);
          if (!original) throw new Error("Reminder no longer exists.");

          try {
            await cancel(original);
            await billReminderRepository.update(id, input);
          } catch (error) {
            const latest = await billReminderRepository.getById(id);
            if (latest?.isEnabled) {
              try {
                await schedule(latest);
              } catch {
                setFeedback({
                  type: "warning",
                  message: "Update failed and the previous notification could not be restored. Please review this reminder."
                });
              }
            }
            throw error;
          }

          try {
            const updated = await billReminderRepository.getById(id);
            if (!updated) throw new Error("Unable to load the updated reminder.");
            if (updated.isEnabled) await schedule(updated);
          } catch (error) {
            schedulingError = error;
          }
        });
      } else {
        id = await billReminderRepository.create(input);

        await withBillReminderLock(id, async ({ schedule }) => {
          try {
            const reminder = await billReminderRepository.getById(id);
            if (!reminder) throw new Error("Unable to load the saved reminder for scheduling.");
            if (reminder.isEnabled) await schedule(reminder);
          } catch (error) {
            schedulingError = error;
          }
        });
      }

      setFormVisible(false);
      setEditingReminder(null);
      await load();

      if (schedulingError) {
        setFeedback({
          type: "warning",
          message: schedulingError instanceof Error
            ? `Reminder ${currentEditing ? "updated" : "saved"}, but notification setup failed: ${schedulingError.message}`
            : "Reminder saved, but notification setup failed. Please check notification permissions."
        });
      } else {
        setFeedback({
          type: "success",
          message: currentEditing
            ? "Bill reminder updated successfully."
            : "Bill reminder created successfully."
        });
      }
    } catch (error) {
      Alert.alert(
        currentEditing ? "Unable to update reminder" : "Unable to save reminder",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setSaving(false);
    }
  }
  async function toggleReminder(item: BillReminder) {
    try {
      await withBillReminderLock(item.id, async ({ cancel, schedule }) => {
        const current = await billReminderRepository.getById(item.id);
        if (!current) return;

        if (current.isEnabled) {
          try {
            await cancel(current);
            await billReminderRepository.setEnabled(item.id, false);
          } catch (error) {
            const latest = await billReminderRepository.getById(item.id);
            if (latest?.isEnabled) await schedule(latest);
            throw error;
          }
        } else {
          await billReminderRepository.setEnabled(item.id, true);
          const updated = await billReminderRepository.getById(item.id);
          if (updated) await schedule(updated);
        }
      });

      await load();
    } catch (error) {
      Alert.alert("Notification error", error instanceof Error ? error.message : "Please try again.");
    }
  }

  function removeReminder(item: BillReminder) {
    setDeleteTarget(item);
  }

  async function confirmDeleteReminder() {
    const item = deleteTarget;
    if (!item) return;

    try {
      await withBillReminderLock(item.id, async ({ cancel, schedule }) => {
        const current = await billReminderRepository.getById(item.id);
        if (!current) return;

        try {
          await cancel(current);
          await billReminderRepository.delete(item.id);
        } catch (error) {
          const latest = await billReminderRepository.getById(item.id);
          if (latest?.isEnabled) await schedule(latest);
          throw error;
        }
      });

      setDeleteTarget(null);
      await load();
    } catch {
      setDeleteTarget(null);
      setFeedback({
        type: "warning",
        message: "Could not delete this reminder. Please try again."
      });
    }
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
                    <Text style={styles.muted}>Due: {(item.dueDate ? formatDisplayDate(item.dueDate) : 'No fixed due date')}</Text>
                    <Text style={styles.muted}>
                      {formatDisplayTime(item.reminderTime)} · {item.repeatFrequency}
                    </Text>
                  </View>
                  <View style={styles.actions}>
                    <View style={[
                      styles.statusButton,
                      item.isEnabled && styles.statusEnabled
                    ]}>
                      <Text style={[
                        styles.statusText,
                        item.isEnabled && styles.statusTextEnabled
                      ]}>
                        {item.isEnabled ? "Active" : "Paused"}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setSelectedActionReminder(item)}
                      style={styles.menuButton}
                      accessibilityRole="button"
                      accessibilityLabel={`Actions for ${item.title}`}
                    >
                      <MoreVertical size={20} color={colors.textSecondary} />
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
          <Plus size={19} color="#FFFFFF" />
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
                <Text style={styles.formTitle}>{editingReminder ? "Edit bill reminder" : "New bill reminder"}</Text>
                <Text style={styles.formSubtitle}>
                  {editingReminder
                    ? "Update your bill reminder details."
                    : "Set up a reminder for your upcoming payment."}
                </Text>
              </View>
              <TouchableOpacity
                disabled={saving}
                onPress={() => setFormVisible(false)}
                style={styles.closeButton}
              >
                <X size={18} color={colors.textSecondary} />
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
  style={[styles.pickerButton, errors.dueDate && styles.inputError]}
>
  <Text style={styles.pickerText}>{formatDisplayDate(dueDate)}</Text>
  <View style={styles.pickerHint}>
    <Text style={styles.pickerHintText}>Choose date</Text>
    <CalendarDays size={16} color={colors.primary} />
  </View>
</TouchableOpacity>
              <FormError message={errors.dueDate} style={styles.errorText} />

              <Text style={styles.label}>Reminder time</Text>
<TouchableOpacity
  onPress={() => openPicker("time")}
  style={[styles.pickerButton, errors.time && styles.inputError]}
>
  <Text style={styles.pickerText}>{formatDisplayTime(time)}</Text>
  <View style={styles.pickerHint}>
    <Text style={styles.pickerHintText}>Choose time</Text>
    <Clock size={16} color={colors.primary} />
  </View>
</TouchableOpacity>
              <FormError message={errors.time} style={styles.errorText} />

{(frequency === "once" || frequency === "yearly") && (
  <>
    <Text style={styles.label}>Due date</Text>
    <TouchableOpacity
      onPress={() => openPicker("date")}
      style={[styles.pickerButton, errors.dueDate && styles.inputError]}
    >
      <Text style={styles.pickerText}>{formatDisplayDate(dueDate)}</Text>
      <View style={styles.pickerHint}>
        <Text style={styles.pickerHintText}>Choose date</Text>
        <CalendarDays size={16} color={colors.primary} />
      </View>
    </TouchableOpacity>
    <FormError message={errors.dueDate} style={styles.errorText} />
  </>
)}

{frequency === "multiple" && (
  <>
    <Text style={styles.label}>Select dates</Text>
    <TouchableOpacity
      onPress={() => openPicker("date")}
      style={[styles.pickerButton, errors.dueDate && styles.inputError]}
    >
      <Text style={styles.pickerText}>Add a calendar date</Text>
      <View style={styles.pickerHint}>
        <Text style={styles.pickerHintText}>Add date</Text>
        <Plus size={16} color={colors.primary} />
      </View>
    </TouchableOpacity>

    <View style={styles.frequencyRow}>
      {selectedDates.map(date => (
        <TouchableOpacity
          key={date}
          onPress={() => setSelectedDates(previous =>
            previous.filter(item => item !== date)
          )}
          style={styles.frequency}
        >
          <Text style={styles.frequencyText}>
            {formatDisplayDate(date)}  ×
          </Text>
        </TouchableOpacity>
      ))}
    </View>
    <FormError message={errors.dueDate} style={styles.errorText} />
  </>
)}

{frequency === "weekly" && (
  <>
    <Text style={styles.label}>Select weekdays</Text>
    <View style={styles.frequencyRow}>
      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, index) => (
        <TouchableOpacity
          key={day}
          onPress={() => setSelectedWeekdays(previous =>
            previous.includes(index)
              ? previous.filter(item => item !== index)
              : [...previous, index].sort()
          )}
          style={[
            styles.frequency,
            selectedWeekdays.includes(index) && styles.frequencySelected
          ]}
        >
          <Text style={[
            styles.frequencyText,
            selectedWeekdays.includes(index) && styles.frequencyTextSelected
          ]}>
            {day}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
    <FormError message={errors.dueDate} style={styles.errorText} />
  </>
)}

{frequency === "monthly" && (
  <>
    <Text style={styles.label}>Select days of each month</Text>
    <View style={styles.frequencyRow}>
      {Array.from({ length: 31 }, (_, index) => index + 1).map(day => (
        <TouchableOpacity
          key={day}
          onPress={() => setSelectedMonthDays(previous =>
            previous.includes(day)
              ? previous.filter(item => item !== day)
              : [...previous, day].sort((a, b) => a - b)
          )}
          style={[
            styles.frequency,
            selectedMonthDays.includes(day) && styles.frequencySelected
          ]}
        >
          <Text style={[
            styles.frequencyText,
            selectedMonthDays.includes(day) && styles.frequencyTextSelected
          ]}>
            {day}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
    <FormError message={errors.dueDate} style={styles.errorText} />
  </>
)}

              <Text style={styles.label}>Repeat frequency</Text>
              <View style={styles.frequencyRow}>
                {frequencies.map((item) => (
                  <TouchableOpacity
                    key={item.value}
                    onPress={() => {
  setFrequency(item.value);

  if (item.value === "daily" || item.value === "weekly") {
    setBeforeDays("0");
    clearError("beforeDays");
  }
}}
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
                  {saving
                    ? (editingReminder ? "Updating..." : "Saving...")
                    : (editingReminder ? "Update Reminder" : "Save Reminder")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={selectedActionReminder !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedActionReminder(null)}
      >
        <View style={styles.formBackdrop}>
          <TouchableOpacity
            activeOpacity={1}
            style={StyleSheet.absoluteFill}
            onPress={() => setSelectedActionReminder(null)}
          />
          <View style={styles.actionSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.actionHeader}>
              <View style={styles.formHeaderInfo}>
                <Text style={styles.formTitle}>Reminder actions</Text>
                <Text style={styles.muted} numberOfLines={1}>
                  {selectedActionReminder?.title}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedActionReminder(null)}
                style={styles.closeButton}
              >
                <X size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.actionRow}
              onPress={() => {
                const item = selectedActionReminder;
                setSelectedActionReminder(null);
                if (item) openEditForm(item);
              }}
            >
              <Pencil size={18} color={colors.textSecondary} />
              <Text style={styles.actionRowText}>Edit reminder</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionRow}
              onPress={() => {
                const item = selectedActionReminder;
                setSelectedActionReminder(null);
                if (item) void toggleReminder(item);
              }}
            >
              {selectedActionReminder?.isEnabled ? <Pause size={18} color={colors.textSecondary} /> : <Play size={18} color={colors.textSecondary} />}
              <Text style={styles.actionRowText}>
                {selectedActionReminder?.isEnabled ? "Pause reminder" : "Resume reminder"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionRow}
              onPress={() => {
                const item = selectedActionReminder;
                setSelectedActionReminder(null);
                if (item) removeReminder(item);
              }}
            >
              <Trash2 size={18} color={colors.expense} />
              <Text style={styles.actionDeleteText}>Delete reminder</Text>
            </TouchableOpacity>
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
      <ConfirmModal
        visible={deleteTarget !== null}
        title="Delete reminder?"
        message={deleteTarget ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.` : ""}
        confirmText="Delete"
        confirmButtonVariant="danger"
        variant="danger"
        icon="trash"
        onConfirm={confirmDeleteReminder}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        visible={feedback !== null}
        title={feedback?.type === "success" ? "Success" : "Reminder saved"}
        message={feedback?.message ?? ""}
        confirmText="OK"
        showCancel={false}
        confirmButtonVariant="primary"
        variant={feedback?.type === "success" ? "success" : "warning"}
        icon={feedback?.type === "success" ? "success" : "warning"}
        onConfirm={() => setFeedback(null)}
        onCancel={() => setFeedback(null)}
      />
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
    feedbackCard: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      padding: 14,
      borderRadius: 12,
      borderWidth: 1,
      gap: 10,
      marginBottom: 14
    },
    feedbackSuccess: {
      backgroundColor: colors.income + "15",
      borderColor: colors.income
    },
    feedbackWarning: {
      backgroundColor: colors.expense + "12",
      borderColor: colors.expense
    },
    feedbackText: {
      color: colors.text,
      fontSize: 13,
      flex: 1,
      lineHeight: 19
    },
    feedbackClose: {
      color: colors.textSecondary,
      fontSize: 15,
      fontWeight: "700"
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
    menuButton: {
      width: 34,
      height: 34,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surfaceSecondary
    },
    menuIcon: {
      color: colors.text,
      fontSize: 23,
      lineHeight: 25,
      fontWeight: "700"
    },
    menuPanel: {
      flexDirection: "row",
      justifyContent: "flex-end",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 8,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border
    },
    menuAction: {
      paddingVertical: 9,
      paddingHorizontal: 14,
      borderRadius: 10,
      backgroundColor: colors.surfaceSecondary
    },
    menuActionText: {
      color: colors.text,
      fontSize: 12,
      fontWeight: "600"
    },
    menuDeleteText: {
      color: colors.expense,
      fontSize: 12,
      fontWeight: "700"
    },
    editButton: {
      paddingVertical: 5,
      paddingHorizontal: 8
    },
    edit: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "600"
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
    actionSheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: 26,
      borderTopRightRadius: 26,
      paddingTop: 10,
      paddingBottom: 28,
      paddingHorizontal: 20
    },
    actionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingBottom: 18,
      borderBottomWidth: 1,
      borderBottomColor: colors.border
    },
    actionRow: {
      minHeight: 58,
      flexDirection: "row",
      alignItems: "center",
      gap: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border
    },
    actionRowIcon: {
      width: 26,
      color: colors.text,
      fontSize: 21,
      textAlign: "center"
    },
    actionRowText: {
      color: colors.text,
      fontSize: 15,
      fontWeight: "600"
    },
    actionDeleteText: {
      color: colors.expense,
      fontSize: 15,
      fontWeight: "600"
    },    formBackdrop: {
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
  flexDirection: "row",
  alignItems: "center",
  gap: 4
},
pickerHintText: {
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
