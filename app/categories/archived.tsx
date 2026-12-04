import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View
} from "react-native";
import {
  BriefcaseBusiness,
  Car,
  ChartNoAxesCombined,
  CircleEllipsis,
  Clapperboard,
  Gift,
  GraduationCap,
  HeartPulse,
  Receipt,
  RotateCcw,
  ShoppingBag,
  Store,
  Trash2,
  Utensils
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import { AppText } from "@/components/common/AppText";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { ALL_CATEGORIES } from "@/constants/categories";
import { useTheme } from "@/hooks/useTheme";
import { useCategoryStore } from "@/store/category.store";
import type { Category, CategoryType } from "@/types/category.types";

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

type PendingAction = {
  category: Category;
  action: "restore" | "delete";
};

export default function ArchivedCategoriesScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const categories = useCategoryStore((state) => state.categories);
  const isLoading = useCategoryStore((state) => state.isLoading);
  const error = useCategoryStore((state) => state.error);
  const hydrate = useCategoryStore((state) => state.hydrate);
  const restoreCategory = useCategoryStore((state) => state.restoreCategory);
  const deleteArchivedCategory = useCategoryStore((state) => state.deleteArchivedCategory);
  const defaultCategoryIds = useMemo(
    () => new Set(ALL_CATEGORIES.map((category) => category.id)),
    []
  );

  const [type, setType] = useState<CategoryType>("expense");
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [confirmationError, setConfirmationError] = useState("");

  useEffect(() => {
    void hydrate().catch(() => {});
  }, [hydrate]);

  const archivedCategories = useMemo(
    () =>
      categories.filter(
        (category) =>
          category.type === type &&
          category.isArchived &&
          !category.deletedAt
      ),
    [categories, type]
  );

  function confirmAction(category: Category, action: PendingAction["action"]) {
    setConfirmationError("");
    setPendingAction({ category, action });
  }

  async function handleConfirm() {
    if (!pendingAction) return;

    try {
      if (pendingAction.action === "restore") {
        await restoreCategory(pendingAction.category.id);
      } else {
        await deleteArchivedCategory(pendingAction.category.id);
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
          title="Archived Categories"
          subtitle="Restore or permanently delete old categories."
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
              Archived {type === "expense" ? "expenses" : "income"}
            </AppText>
            <AppText size={12} color={colors.textSecondary}>
              {archivedCategories.length} categories
            </AppText>
          </View>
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
        ) : archivedCategories.length === 0 ? (
          <View style={styles.emptyState}>
            <AppText variant="semibold">
              No archived categories
            </AppText>
            <AppText color={colors.textSecondary} size={12}>
              Categories you archive will appear here.
            </AppText>
          </View>
        ) : (
          <View style={styles.categoryCard}>
            {archivedCategories.map((category, index) => {
              const icon = iconOptions.find(
                (item) => item.name === category.icon
              );
              const Icon = icon?.Icon ?? CircleEllipsis;
              const isDefault = defaultCategoryIds.has(category.id);

              return (
                <View
                  key={category.id}
                  style={[
                    styles.categoryRow,
                    index < archivedCategories.length - 1 && styles.rowDivider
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
                      {isDefault ? "Default category" : "Custom category"}
                    </AppText>
                  </View>

                  <Pressable
                    onPress={() => confirmAction(category, "restore")}
                    style={styles.actionButton}
                    accessibilityRole="button"
                    accessibilityLabel={`Restore ${category.name}`}
                    hitSlop={5}
                  >
                    <RotateCcw size={18} color={colors.primary} />
                  </Pressable>

                  {!isDefault ? (
                    <Pressable
                      onPress={() => confirmAction(category, "delete")}
                      style={styles.actionButton}
                      accessibilityRole="button"
                      accessibilityLabel={`Delete ${category.name} permanently`}
                      hitSlop={5}
                    >
                      <Trash2 size={18} color={colors.expense} />
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}

        <AppText color={colors.textSecondary} size={11} style={styles.footerNote}>
          Permanently deleting a category will not remove its saved details from existing transactions.
        </AppText>
      </ScrollView>

      <ConfirmModal
        visible={pendingAction !== null}
        title={
          pendingAction?.action === "delete"
            ? "Delete category permanently?"
            : "Restore category?"
        }
        message={
          confirmationError ||
          (pendingAction?.action === "delete"
            ? `"${pendingAction?.category.name ?? ""}" will be permanently deleted. Existing transaction history will remain unchanged. This action cannot be undone.`
            : `"${pendingAction?.category.name ?? ""}" will become available for new transactions again.`)
        }
        confirmText={
          pendingAction?.action === "delete" ? "Delete permanently" : "Restore"
        }
        variant={pendingAction?.action === "delete" ? "danger" : "warning"}
        icon={pendingAction?.action === "delete" ? "trash" : "warning"}
        onConfirm={handleConfirm}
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
      marginBottom: 12
    },
    listHeading: { gap: 3 },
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
    }
  });
}