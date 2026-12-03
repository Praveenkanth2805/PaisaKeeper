import type { BaseRecord } from "./common.types";

export type CategoryType = "income" | "expense";

export interface Category extends BaseRecord {
  name: string;
  icon: string;
  color: string;
  type: CategoryType;
  isArchived: boolean;
}

export interface CreateCategoryInput {
  name: string;
  icon: string;
  color: string;
  type: CategoryType;
}

export type UpdateCategoryInput = Partial<CreateCategoryInput>;