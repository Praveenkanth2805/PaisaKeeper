import type {
  BudgetData,
  CategoryData,
  ChartData,
  DashboardInsight,
  DashboardSummary
} from "@/features/dashboard/dashboard.types";

export const mockDashboardSummary: DashboardSummary = {
  totalBalance: 8450000,
  monthlyIncome: 4500000,
  monthlyExpense: 1850000,
  monthlySavings: 2650000,
  incomeChange: 12.5,
  expenseChange: -8.2,
  savingsRate: 58.9
};

export const mockChartData: ChartData[] = [
  { label: "Jan", income: 3200000, expense: 2100000 },
  { label: "Feb", income: 3800000, expense: 2400000 },
  { label: "Mar", income: 3500000, expense: 1900000 },
  { label: "Apr", income: 4200000, expense: 2800000 },
  { label: "May", income: 3900000, expense: 2200000 },
  { label: "Jun", income: 4500000, expense: 1850000 }
];

export const mockCategoryData: CategoryData[] = [
  { id: "food", name: "Food & Dining", amount: 650000, percentage: 35, color: "#F59E0B", icon: "utensils" },
  { id: "shopping", name: "Shopping", amount: 420000, percentage: 23, color: "#A855F7", icon: "shopping-bag" },
  { id: "transport", name: "Transport", amount: 320000, percentage: 17, color: "#3B82F6", icon: "car" },
  { id: "bills", name: "Bills & Utilities", amount: 280000, percentage: 15, color: "#EC4899", icon: "receipt" },
  { id: "others", name: "Others", amount: 180000, percentage: 10, color: "#64748B", icon: "ellipsis" }
];

export const mockBudgets: BudgetData[] = [
  { id: "food", name: "Food & Dining", spent: 650000, limit: 1000000, color: "#F59E0B", icon: "utensils" },
  { id: "shopping", name: "Shopping", spent: 420000, limit: 500000, color: "#A855F7", icon: "shopping-bag" },
  { id: "transport", name: "Transport", spent: 320000, limit: 400000, color: "#3B82F6", icon: "car" }
];

export const mockInsights: DashboardInsight[] = [
  {
    id: "1",
    title: "Great savings progress!",
    description: "You saved 58.9% of your income this month.",
    type: "success"
  },
  {
    id: "2",
    title: "Shopping budget is getting close",
    description: "You have used 84% of your shopping budget.",
    type: "warning"
  }
];