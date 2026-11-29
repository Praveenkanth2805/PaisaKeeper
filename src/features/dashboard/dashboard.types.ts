export interface DashboardSummary {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  monthlySavings: number;
  incomeChange: number;
  expenseChange: number;
  savingsRate: number;
}

export interface ChartData {
  label: string;
  income: number;
  expense: number;
}

export interface CategoryData {
  id: string;
  name: string;
  amount: number;
  percentage: number;
  color: string;
  icon: string;
}

export interface BudgetData {
  id: string;
  name: string;
  spent: number;
  limit: number;
  color: string;
  icon: string;
}

export interface DashboardInsight {
  id: string;
  title: string;
  description: string;
  type: "success" | "warning" | "info";
}