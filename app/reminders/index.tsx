import { useEffect, useState } from "react";
import {
  Alert, Modal, Platform, ScrollView, StyleSheet, Text,
  TextInput, TouchableOpacity, View
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScreenBackButton } from "@/components/common/ScreenBackButton";
import { useTheme } from "@/hooks/useTheme";
import { billReminderRepository } from "@/features/notifications/bill-reminder.repository";
import { scheduleBillReminder, cancelBillReminder } from "@/features/notifications/bill-reminder.utils";
import type { BillReminder, RepeatFrequency } from "@/features/notifications/bill-reminder.types";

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
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerMode, setPickerMode] = useState<"date" | "time">("date");
  const [pickerValue, setPickerValue] = useState(() => new Date());

  async function load() {
    setItems(await billReminderRepository.getAll());
  }

  useEffect(() => {
    load();
  }, []);

  function openPicker(mode: "date" | "time") {
    setPickerMode(mode);
    setPickerValue(parseDate(dueDate, time));
    setPickerVisible(true);
  }

  function handlePickerChange(_: unknown, selectedDate?: Date) {
    if (selectedDate) {
      setPickerValue(selectedDate);
      if (pickerMode === "date") setDueDate(formatDate(selectedDate));
      else setTime(formatTime(selectedDate));
    }
    if (Platform.OS !== "ios") setPickerVisible(false);
  }

  async function addReminder() {
    const value = Number(amount);
    if (!title.trim() || !Number.isFinite(value) || value < 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
        !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) ||
        !Number.isInteger(Number(beforeDays)) || Number(beforeDays) < 0) {
      Alert.alert("Invalid details", "Enter a title, valid amount, date and time.");
      return;
    }

    setSaving(true);
    try {
      const id = await billReminderRepository.create({
        title: title.trim(),
        amount: Math.round(value * 100),
        dueDate,
        reminderTime: time,
        remindBeforeDays: Number(beforeDays),
        repeatFrequency: frequency
      });

      const reminder = await billReminderRepository.getById(id);
      if (reminder) await scheduleBillReminder(reminder);

      setTitle("");
      setAmount("");
      await load();
      Alert.alert("Saved", "Bill reminder has been created.");
    } catch (error) {
      Alert.alert("Unable to save", error instanceof Error ? error.message : "Please try again.");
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
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <ScreenBackButton />
        <Text style={styles.title}>Bill Reminders</Text>
        <Text style={styles.subtitle}>Keep track of upcoming payments.</Text>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>New reminder</Text>
          <TextInput value={title} onChangeText={setTitle} placeholder="Bill name" placeholderTextColor={colors.textMuted} style={styles.input} />
          <TextInput value={amount} onChangeText={setAmount} placeholder="Amount in ₹" placeholderTextColor={colors.textMuted} keyboardType="decimal-pad" style={styles.input} />

          <Text style={styles.label}>Due date</Text>
          <TouchableOpacity onPress={() => openPicker("date")} style={styles.pickerButton}>
            <Text style={styles.pickerText}>{dueDate}</Text>
            <Text style={styles.pickerHint}>Choose date</Text>
          </TouchableOpacity>

          <Text style={styles.label}>Reminder time</Text>
          <TouchableOpacity onPress={() => openPicker("time")} style={styles.pickerButton}>
            <Text style={styles.pickerText}>{time}</Text>
            <Text style={styles.pickerHint}>Choose time</Text>
          </TouchableOpacity>

          <TextInput value={beforeDays} onChangeText={setBeforeDays} placeholder="Remind before days" placeholderTextColor={colors.textMuted} keyboardType="number-pad" style={styles.input} />

          <Text style={styles.label}>Repeat</Text>
          <View style={styles.frequencyRow}>
            {frequencies.map((item) => (
              <TouchableOpacity key={item.value} onPress={() => setFrequency(item.value)} style={[styles.frequency, frequency === item.value && styles.frequencySelected]}>
                <Text style={[styles.frequencyText, frequency === item.value && styles.frequencyTextSelected]}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity disabled={saving} onPress={addReminder} style={[styles.addButton, saving && styles.disabled]}>
            <Text style={styles.addButtonText}>{saving ? "Saving..." : "Add reminder"}</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Your reminders</Text>
        {items.length === 0 ? (
          <View style={styles.card}><Text style={styles.empty}>No bill reminders yet.</Text></View>
        ) : items.map((item) => (
          <View key={item.id} style={styles.card}>
            <View style={styles.itemHeader}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemTitle}>{item.title}</Text>
                <Text style={styles.muted}>₹{(item.amount / 100).toFixed(2)} · {item.dueDate}</Text>
                <Text style={styles.muted}>{item.reminderTime} · {item.repeatFrequency}</Text>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity onPress={() => toggleReminder(item)}>
                  <Text style={styles.action}>{item.isEnabled ? "On" : "Off"}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => removeReminder(item)}>
                  <Text style={styles.delete}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      <Modal visible={pickerVisible && Platform.OS === "ios"} transparent animationType="fade" onRequestClose={() => setPickerVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.pickerModal}>
            <Text style={styles.sectionTitle}>{pickerMode === "date" ? "Select due date" : "Select reminder time"}</Text>
            <DateTimePicker
              value={pickerValue}
              mode={pickerMode}
              display="spinner"
              onChange={handlePickerChange}
              themeVariant={colors.background === "#000000" ? "dark" : "light"}
            />
            <TouchableOpacity onPress={() => setPickerVisible(false)} style={styles.addButton}>
              <Text style={styles.addButtonText}>Done</Text>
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

function createStyles(colors: Record<string, string>) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { padding: 20, paddingBottom: 36, gap: 12 },
    title: { fontSize: 28, fontWeight: "800", color: colors.text },
    subtitle: { color: colors.textSecondary, marginBottom: 8 },
    card: { backgroundColor: colors.surface, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: colors.border, gap: 12 },
    sectionTitle: { fontSize: 17, fontWeight: "700", color: colors.text },
    input: { backgroundColor: colors.surfaceSecondary, color: colors.text, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 12, borderWidth: 1, borderColor: colors.border },
    label: { color: colors.text, fontWeight: "600" },
    pickerButton: { backgroundColor: colors.surfaceSecondary, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 13, borderWidth: 1, borderColor: colors.border, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    pickerText: { color: colors.text, fontWeight: "600" },
    pickerHint: { color: colors.textMuted, fontSize: 12 },
    frequencyRow: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
    frequency: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.surfaceSecondary },
    frequencySelected: { backgroundColor: colors.primary },
    frequencyText: { color: colors.textSecondary, fontSize: 12, fontWeight: "600" },
    frequencyTextSelected: { color: colors.white },
    addButton: { backgroundColor: colors.primary, padding: 14, borderRadius: 12, alignItems: "center" },
    addButtonText: { color: colors.white, fontWeight: "700" },
    disabled: { opacity: 0.6 },
    empty: { color: colors.textSecondary, textAlign: "center", padding: 12 },
    itemHeader: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
    itemInfo: { flex: 1, minWidth: 0, gap: 5 },
    itemTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
    muted: { color: colors.textSecondary, fontSize: 12 },
    actions: { gap: 12, alignItems: "flex-end" },
    action: { color: colors.primary, fontWeight: "700" },
    delete: { color: colors.expense, fontWeight: "600" },
    modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: 20 },
    pickerModal: { backgroundColor: colors.surface, borderRadius: 18, padding: 18, gap: 12 }
  });
}