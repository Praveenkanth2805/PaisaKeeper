export interface TransactionCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: "income" | "expense";
}

export const EXPENSE_CATEGORIES: TransactionCategory[] = [
  { id: "food", name: "Food & Dining", icon: "utensils", color: "#F59E0B", type: "expense" },
  { id: "transport", name: "Transport", icon: "car", color: "#3B82F6", type: "expense" },
  { id: "shopping", name: "Shopping", icon: "shopping-bag", color: "#A855F7", type: "expense" },
  { id: "bills", name: "Bills & Utilities", icon: "receipt", color: "#EC4899", type: "expense" },
  { id: "health", name: "Health", icon: "heart-pulse", color: "#EF4444", type: "expense" },
  { id: "education", name: "Education", icon: "graduation-cap", color: "#6366F1", type: "expense" },
  { id: "entertainment", name: "Entertainment", icon: "clapperboard", color: "#14B8A6", type: "expense" },
  { id: "other_expense", name: "Others", icon: "circle-ellipsis", color: "#64748B", type: "expense" }
];

export const INCOME_CATEGORIES: TransactionCategory[] = [
  { id: "salary", name: "Salary", icon: "briefcase-business", color: "#16A34A", type: "income" },
  { id: "business", name: "Business", icon: "store", color: "#0D9488", type: "income" },
  { id: "investment", name: "Investment", icon: "chart-no-axes-combined", color: "#2563EB", type: "income" },
  { id: "gift", name: "Gift", icon: "gift", color: "#D946EF", type: "income" },
  { id: "other_income", name: "Others", icon: "circle-ellipsis", color: "#64748B", type: "income" }
];

export const ALL_CATEGORIES = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES
];