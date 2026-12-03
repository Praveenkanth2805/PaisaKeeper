import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View
} from "react-native";
import {
  Archive,
  BriefcaseBusiness,
  Car,
  ChartNoAxesCombined,
  Check,
  CircleEllipsis,
  Clapperboard,
  Gift,
  GraduationCap,
  HeartPulse,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  ShoppingBag,
  Store,
  Utensils,
  X
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import { AppText } from "@/components/common/AppText";
import { useTheme } from "@/hooks/useTheme";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { ALL_CATEGORIES } from "@/constants/categories";
import { useCategoryStore } from "@/store/category.store";
import type {
  Category,
  CategoryType
} from "@/types/category.types";

const iconOptions = [
  { name: "utensils", Icon: Utensils },
  { name: "car", Icon: Car },
  { name: "shopping-bag", Icon: ShoppingBag },
  { name: "receipt", Icon: Receipt },
  { name: "heart-pulse", Icon: HeartPulse },
  { name: "graduation-cap", Icon: GraduationCap },
  { name: "clapperboard", Icon: Clapperboard },
  { name: "circle-ellipsis", Icon: CircleEllipsis },
  { name: "briefcase-business", Icon: BriefcaseBusiness },
  { name: "store", Icon: Store },
  { name: "chart-no-axes-combined", Icon: ChartNoAxesCombined },
  { name: "gift", Icon: Gift }
] as const;

const colorOptions = [
  "#F59E0B", "#3B82F6", "#A855F7", "#EC4899",
  "#EF4444", "#6366F1", "#14B8A6", "#64748B",
  "#16A34A", "#0D9488", "#2563EB", "#D946EF",
  "#EA580C", "#0891B2", "#7C3AED", "#475569"
];

type IconName = typeof iconOptions[number]["name"];

export default function CategoriesScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const categories = useCategoryStore((state) => state.categories);
  const isLoading = useCategoryStore((state) => state.isLoading);
  const error = useCategoryStore((state) => state.error);
  const hydrate = useCategoryStore((state) => state.hydrate);
  const addCategory = useCategoryStore((state) => state.addCategory);
  const updateCategory = useCategoryStore((state) => state.updateCategory);
  const archiveCategory = useCategoryStore((state) => state.archiveCategory);
  const restoreCategory = useCategoryStore((state) => state.restoreCategory);
  const clearError = useCategoryStore((state) => state.clearError);

  const [type, setType] = useState<CategoryType>("expense");
  const [showArchived, setShowArchived] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [selectedIcon, setSelectedIcon] = useState<IconName>("circle-ellipsis");
  const [selectedColor, setSelectedColor] = useState(colorOptions[0]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [pendingAction, setPendingAction] = useState<{ category: Category; action: "archive" | "restore" } | null>(null);
  const [confirmationError, setConfirmationError] = useState("");
  const defaultCategoryIds = useMemo(() => new Set(ALL_CATEGORIES.map((category) => category.id)), []);

  useEffect(() => {
    void hydrate().catch(() => {});
  }, [hydrate]);

  const visibleCategories = useMemo(
    () =>
      categories.filter(
        (category) =>
          category.type === type &&
          category.isArchived === showArchived &&
          !category.deletedAt
      ),
    [categories, type, showArchived]
  );

  function openAddModal() {
    setEditingCategory(null);
    setName("");
    setSelectedIcon("circle-ellipsis");
    setSelectedColor(colorOptions[0]);
    setFormError("");
    clearError();
    setModalVisible(true);
  }

  function openEditModal(category: Category) {
    setEditingCategory(category);
    setName(category.name);
    setSelectedIcon(
      iconOptions.some((item) => item.name === category.icon)
        ? category.icon as IconName
        : "circle-ellipsis"
    );
    setSelectedColor(category.color);
    setFormError("");
    clearError();
    setModalVisible(true);
  }

  function closeModal() {
    if (saving) return;
    setModalVisible(false);
    setEditingCategory(null);
    setFormError("");
  }

  async function handleSave() {
    const trimmedName = name.trim();

    if (!trimmedName) {
      setFormError("Enter a category name.");
      return;
    }

    if (trimmedName.length > 30) {
      setFormError("Category name cannot exceed 30 characters.");
      return;
    }

    setSaving(true);
    setFormError("");

    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, {
          name: trimmedName,
          icon: selectedIcon,
          color: selectedColor
        });
      } else {
        await addCategory({
          name: trimmedName,
          icon: selectedIcon,
          color: selectedColor,
          type
        });
      }

      setModalVisible(false);
      setEditingCategory(null);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to save category."
      );
    } finally {
      setSaving(false);
    }
  }

  function handleArchive(category: Category) {
    setConfirmationError("");
    setPendingAction({ category, action: "archive" });
  }

  function handleRestore(category: Category) {
    setConfirmationError("");
    setPendingAction({ category, action: "restore" });
  }

  async function confirmCategoryAction() {
    if (!pendingAction) return;

    try {
      if (pendingAction.action === "archive") {
        await archiveCategory(pendingAction.category.id);
      } else {
        await restoreCategory(pendingAction.category.id);
      }
      setPendingAction(null);
      setConfirmationError("");
    } catch (err) {
      setConfirmationError(
        err instanceof Error ? err.message : "Please try again."
      );
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <AppHeader
          title="Manage Categories"
          subtitle="Organize your income and expenses."
          showBack
        />

        <View style={styles.tabs}>
          {(["expense", "income"] as const).map((item) => {
            const selected = type === item;
            return (
              <Pressable
                key={item}
                onPress={() => setType(item)}
                style={[
                  styles.tab,
                  selected && styles.selectedTab,
                  selected && {
                    backgroundColor:
                      item === "expense" ? colors.expenseSoft : colors.incomeSoft
                  }
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
              >
                <AppText
                  color={
                    selected
                      ? item === "expense" ? colors.expense : colors.income
                      : colors.textSecondary
                  }
                  variant="semibold"
                  size={14}
                >
                  {item === "expense" ? "Expense" : "Income"}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.listHeader}>
          <View style={styles.listHeading}>
            <AppText size={17} variant="bold">
              {showArchived ? "Archived categories" : "Your categories"}
            </AppText>
            <AppText size={12} color={colors.textSecondary}>
              {visibleCategories.length} categories
            </AppText>
          </View>
          <Pressable
            onPress={() => setShowArchived((value) => !value)}
            style={styles.archiveToggle}
          >
            <AppText color={colors.primary} size={12} variant="semibold">
              {showArchived ? "View active" : "View archived"}
            </AppText>
          </Pressable>
        </View>

        {isLoading && categories.length === 0 ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator color={colors.primary} size="large" />
            <AppText color={colors.textSecondary}>
              Loading categories...
            </AppText>
          </View>
        ) : error && categories.length === 0 ? (
          <View style={styles.stateContainer}>
            <AppText color={colors.expense}>{error}</AppText>
            <Pressable onPress={() => void hydrate()}>
              <AppText color={colors.primary} variant="semibold">
                Try again
              </AppText>
            </Pressable>
          </View>
        ) : visibleCategories.length === 0 ? (
          <View style={styles.emptyState}>
            <AppText variant="semibold">
              {showArchived ? "No archived categories" : "No categories yet"}
            </AppText>
            <AppText color={colors.textSecondary} size={12}>
              {showArchived
                ? "Archived categories will appear here."
                : "Add a category to organize your transactions."}
            </AppText>
          </View>
        ) : (
          <View style={styles.categoryCard}>
            {visibleCategories.map((category, index) => {
              const icon = iconOptions.find(
                (item) => item.name === category.icon
              );
              const Icon = icon?.Icon ?? CircleEllipsis;

              return (
                <View
                  key={category.id}
                  style={[
                    styles.categoryRow,
                    index < visibleCategories.length - 1 && styles.rowDivider
                  ]}
                >
                  <View
                    style={[
                      styles.categoryIcon,
                      { backgroundColor: `${category.color}20` }
                    ]}
                  >
                    <Icon size={20} color={category.color} />
                  </View>
                  <View style={styles.categoryInfo}>
                    <AppText variant="semibold" size={14}>
                      {category.name}
                    </AppText>
                    <AppText color={colors.textSecondary} size={11}>
                      {showArchived
                        ? "Archived"
                        : !defaultCategoryIds.has(category.id)
                          ? "Custom category"
                          : "Default category"}
                    </AppText>
                  </View>
                  {showArchived ? (
                    <Pressable
                      onPress={() => handleRestore(category)}
                      style={styles.actionButton}
                      accessibilityRole="button"
                      accessibilityLabel={`Restore ${category.name}`}
                    >
                      <RotateCcw size={18} color={colors.primary} />
                    </Pressable>) : !defaultCategoryIds.has(category.id) ? (
                    <>
                      <Pressable
                        onPress={() => openEditModal(category)}
                        style={styles.actionButton}
                        accessibilityRole="button"
                        accessibilityLabel={`Edit ${category.name}`}
                      >
                        <Pencil size={17} color={colors.textSecondary} />
                      </Pressable>
                      <Pressable
                        onPress={() => handleArchive(category)}
                        style={styles.actionButton}
                        accessibilityRole="button"
                        accessibilityLabel={`Archive ${category.name}`}
                      >
                        <Archive size={18} color={colors.textSecondary} />
                      </Pressable>
                    </>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}

        {!showArchived && (
          <Pressable style={styles.addButton} onPress={openAddModal}>
            <Plus size={19} color="#FFFFFF" />
            <AppText color="#FFFFFF" variant="semibold" size={14}>
              Add Category
            </AppText>
          </Pressable>
        )}

        <AppText color={colors.textSecondary} size={11} style={styles.footerNote}>
          Archived categories stay linked to your existing transaction history.
        </AppText>
      </ScrollView>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeModal} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitle}>
                <AppText size={18} variant="bold">
                  {editingCategory ? "Edit Category" : "New Category"}
                </AppText>
                <AppText color={colors.textSecondary} size={12}>
                  {editingCategory
                    ? "Update your category details."
                    : `Create an ${type} category.`}
                </AppText>
              </View>
              <Pressable onPress={closeModal} disabled={saving} hitSlop={10}>
                <X size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalContent}
            >
              <AppText size={13} variant="semibold">Category name</AppText>
              <TextInput
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  setFormError("");
                }}
                placeholder="e.g. Groceries"
                placeholderTextColor={colors.textMuted}
                maxLength={30}
                autoCapitalize="words"
                style={styles.nameInput}
              />

              <AppText size={13} variant="semibold">Choose icon</AppText>
              <View style={styles.iconGrid}>
                {iconOptions.map(({ name: iconName, Icon }) => {
                  const selected = selectedIcon === iconName;
                  return (
                    <Pressable
                      key={iconName}
                      onPress={() => setSelectedIcon(iconName)}
                      style={[
                        styles.iconOption,
                        selected && styles.selectedIconOption
                      ]}
                    >
                      <Icon
                        size={21}
                        color={selected ? colors.primary : colors.textSecondary}
                      />
                    </Pressable>
                  );
                })}
              </View>

              <AppText size={13} variant="semibold">Choose color</AppText>
              <View style={styles.colorGrid}>
                {colorOptions.map((color) => {
                  const selected = selectedColor === color;
                  return (
                    <Pressable
                      key={color}
                      onPress={() => setSelectedColor(color)}
                      style={[
                        styles.colorOption,
                        { backgroundColor: color },
                        selected && styles.selectedColorOption
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Select color ${color}`}
                    >
                      {selected && <Check size={17} color="#FFFFFF" />}
                    </Pressable>
                  );
                })}
              </View>

              {formError ? (
                <AppText color={colors.expense} size={12}>
                  {formError}
                </AppText>
              ) : null}

              <Pressable
                onPress={() => void handleSave()}
                disabled={saving}
                style={[styles.saveButton, saving && styles.disabledButton]}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <AppText color="#FFFFFF" variant="semibold">
                    {editingCategory ? "Save Changes" : "Create Category"}
                  </AppText>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
      <ConfirmModal
        visible={pendingAction !== null}
        title={pendingAction?.action === "archive" ? "Archive category?" : "Restore category?"}
        message={
          confirmationError ||
          (pendingAction?.action === "archive"
            ? `"${pendingAction.category.name}" will be hidden from new transactions. Existing transaction history will remain unchanged.`
            : `"${pendingAction?.category.name ?? ""}" will become available for new transactions again.`)
        }
        confirmText={pendingAction?.action === "archive" ? "Archive" : "Restore"}
        variant={pendingAction?.action === "archive" ? "danger" : "warning"}
        icon={pendingAction?.action === "archive" ? "trash" : "warning"}
        onConfirm={confirmCategoryAction}
        onCancel={() => {
          setPendingAction(null);
          setConfirmationError("");
        }}
      />
</SafeAreaView>
  );
}

function createStyles(colors: ReturnType<typeof useTheme>["colors"]) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { padding: 20, paddingBottom: 32, flexGrow: 1 },
    tabs: {
      flexDirection: "row",
      padding: 4,
      borderRadius: 14,
      backgroundColor: colors.surfaceSecondary,
      marginBottom: 22
    },
    tab: {
      flex: 1,
      minHeight: 42,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 11
    },
    selectedTab: { borderWidth: 1, borderColor: colors.border },
    listHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
      gap: 10
    },
    listHeading: { gap: 3 },
    archiveToggle: { paddingVertical: 8, paddingHorizontal: 4 },
    categoryCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      paddingHorizontal: 14
    },
    categoryRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      minHeight: 70,
      paddingVertical: 10
    },
    rowDivider: {
      borderBottomWidth: 1,
      borderBottomColor: colors.border
    },
    categoryIcon: {
      width: 42,
      height: 42,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center"
    },
    categoryInfo: { flex: 1, gap: 4 },
    actionButton: {
      width: 34,
      height: 38,
      alignItems: "center",
      justifyContent: "center"
    },
    addButton: {
      minHeight: 50,
      marginTop: 16,
      borderRadius: 14,
      backgroundColor: colors.primary,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 9
    },
    stateContainer: {
      minHeight: 160,
      alignItems: "center",
      justifyContent: "center",
      gap: 12
    },
    emptyState: {
      minHeight: 145,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      padding: 20
    },
    footerNote: {
      textAlign: "center",
      lineHeight: 17,
      marginTop: 15
    },
    modalOverlay: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: colors.overlay
    },
    modalSheet: {
      maxHeight: "88%",
      backgroundColor: colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingTop: 20,
      paddingHorizontal: 20,
      paddingBottom: 28
    },
    modalHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingBottom: 17,
      borderBottomWidth: 1,
      borderBottomColor: colors.border
    },
    modalTitle: { flex: 1, gap: 4 },
    modalContent: { gap: 13, paddingTop: 17, paddingBottom: 8 },
    nameInput: {
      minHeight: 48,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.surfaceSecondary,
      paddingHorizontal: 13,
      color: colors.text,
      fontSize: 14
    },
    iconGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10
    },
    iconOption: {
      width: 43,
      height: 43,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceSecondary
    },
    selectedIconOption: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft
    },
    colorGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 13,
      paddingVertical: 4
    },
    colorOption: {
      width: 31,
      height: 31,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 2,
      borderColor: "transparent"
    },
    selectedColorOption: {
      borderColor: colors.text,
      transform: [{ scale: 1.12 }]
    },
    saveButton: {
      minHeight: 49,
      borderRadius: 13,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 7
    },
    disabledButton: { opacity: 0.6 }
  });
}