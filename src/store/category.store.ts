import { create } from "zustand";
import { ALL_CATEGORIES } from "@/constants/categories";
import type {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput
} from "@/types/category.types";
import { categoryRepository } from "@/database/repositories/category.repository";
import { initializeDatabase } from "@/database/bootstrap";

interface CategoryState {
  categories: Category[];
  isLoading: boolean;
  isHydrated: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  reload: () => Promise<void>;
  addCategory: (input: CreateCategoryInput) => Promise<Category>;
  updateCategory: (id: string, updates: UpdateCategoryInput) => Promise<void>;
  archiveCategory: (id: string) => Promise<void>;
  restoreCategory: (id: string) => Promise<void>;
  deleteArchivedCategory: (id: string) => Promise<void>;
  clearError: () => void;
}

const DEFAULT_CATEGORY_IDS = new Set(ALL_CATEGORIES.map((category) => category.id));
let hydrationPromise: Promise<void> | null = null;

function createId(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === "x" ? random : (random & 3) | 8;
    return value.toString(16);
  });
}

function normalizeName(name: string): string {
  return name.trim().toLocaleLowerCase();
}

function validateCategoryName(name: string): string {
  const value = name.trim();
  if (!value) throw new Error("Category name is required.");
  if (value.length > 30) throw new Error("Category name cannot exceed 30 characters.");
  return value;
}

function ensureUniqueName(
  categories: Category[],
  name: string,
  type: Category["type"],
  excludeId?: string
): void {
  const duplicate = categories.some(
    (category) =>
      category.id !== excludeId &&
      category.type === type &&
      !category.isArchived &&
      !category.deletedAt &&
      normalizeName(category.name) === normalizeName(name)
  );

  if (duplicate) {
    throw new Error("A category with this name already exists.");
  }
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: [],
  isLoading: false,
  isHydrated: false,
  error: null,

  hydrate: async () => {
    if (get().isHydrated) return;
    if (hydrationPromise) return hydrationPromise;

    hydrationPromise = (async () => {
      set({ isLoading: true, error: null });

      try {
        await initializeDatabase();
        const categories = await categoryRepository.getAll(true);

        set({
          categories,
          isLoading: false,
          isHydrated: true,
          error: null
        });
      } catch (error) {
        set({
          isLoading: false,
          error: error instanceof Error ? error.message : "Unable to load categories"
        });
        throw error;
      } finally {
        hydrationPromise = null;
      }
    })();

    return hydrationPromise;
  },

  reload: async () => {
    await initializeDatabase();
    const categories = await categoryRepository.getAll(true);
    set({ categories, error: null });
  },

  addCategory: async (input) => {
    await get().hydrate();

    const name = validateCategoryName(input.name);
    ensureUniqueName(get().categories, name, input.type);

    if (!input.icon.trim() || !input.color.trim()) {
      throw new Error("Category icon and color are required.");
    }

    const now = new Date().toISOString();

    const category: Category = {
      id: createId(),
      name,
      icon: input.icon.trim(),
      color: input.color.trim(),
      type: input.type,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      version: 1,
      syncStatus: "pending"
    };

    await categoryRepository.create(category);

    set((state) => ({
      categories: [...state.categories, category],
      error: null
    }));

    return category;
  },

  updateCategory: async (id, updates) => {
    await get().hydrate();

    const existing = get().categories.find(
      (category) => category.id === id && !category.deletedAt
    );

    if (!existing) throw new Error("Category not found.");

    if (DEFAULT_CATEGORY_IDS.has(id)) {

      throw new Error("Default categories cannot be edited.");

    }

    
    const name = updates.name !== undefined
      ? validateCategoryName(updates.name)
      : existing.name;
    const type = updates.type ?? existing.type;

    ensureUniqueName(get().categories, name, type, id);

    const updated: Category = {
      ...existing,
      ...updates,
      name,
      type,
      icon: updates.icon?.trim() || existing.icon,
      color: updates.color?.trim() || existing.color,
      updatedAt: new Date().toISOString(),
      version: existing.version + 1,
      syncStatus: "pending"
    };

    await categoryRepository.update(updated);

    set((state) => ({
      categories: state.categories.map((category) =>
        category.id === id ? updated : category
      ),
      error: null
    }));
  },

  archiveCategory: async (id) => {
    await get().hydrate();

    const existing = get().categories.find(
      (category) => category.id === id && !category.deletedAt
    );

    if (!existing) throw new Error("Category not found.");

    if (DEFAULT_CATEGORY_IDS.has(id)) {

      throw new Error("Default categories cannot be archived.");

    }
    if (existing.isArchived) throw new Error("Category is already archived.");

    const now = new Date().toISOString();
    await categoryRepository.archive(id, now);

    set((state) => ({
      categories: state.categories.map((category) =>
        category.id === id
          ? {
              ...category,
              isArchived: true,
              updatedAt: now,
              version: category.version + 1,
              syncStatus: "pending"
            }
          : category
      ),
      error: null
    }));
  },

  restoreCategory: async (id) => {
    await get().hydrate();

    const existing = get().categories.find(
      (category) => category.id === id && !category.deletedAt
    );

    if (!existing) throw new Error("Category not found.");
    if (!existing.isArchived) throw new Error("Category is not archived.");

    ensureUniqueName(get().categories, existing.name, existing.type, id);

    const now = new Date().toISOString();
    await categoryRepository.restore(id, now);

    set((state) => ({
      categories: state.categories.map((category) =>
        category.id === id
          ? {
              ...category,
              isArchived: false,
              updatedAt: now,
              version: category.version + 1,
              syncStatus: "pending"
            }
          : category
      ),
      error: null
    }));
  },

  deleteArchivedCategory: async (id) => {
    await get().hydrate();

    const existing = get().categories.find(
      (category) => category.id === id && !category.deletedAt
    );

    if (!existing) throw new Error("Category not found.");
    if (DEFAULT_CATEGORY_IDS.has(id)) {
      throw new Error("Default categories cannot be deleted.");
    }
    if (!existing.isArchived) {
      throw new Error("Only archived categories can be deleted.");
    }

    await categoryRepository.deleteArchived(id);

    set((state) => ({
      categories: state.categories.filter((category) => category.id !== id),
      error: null
    }));
  },

  clearError: () => set({ error: null })
}));