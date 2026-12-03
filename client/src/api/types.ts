export type AuthResponse = {
  username: string;
  email: string;
  token: string;
  refreshToken: string;
  accessTokenExpiresUtc: string;
};

export type Category = {
  id: number;
  name: string;
  userId: string;
  totalAmount: number;
};

export type Expense = {
  id: number;
  amount: number;
  description?: string;
  username?: string;
  userId: string;
  categoryName?: string;
  categoryId: number;
  date: string;
};

export type PagedExpenses = {
  items: Expense[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
};

export type MonthlyReport = {
  monthName: string;
  totalExpenses: number;
  topCategories: Category[];
  averagePerDay: number;
};

export type SummaryReport = {
  totalLifeTimeSpent: number;
  totalExpensesRecorded: number;
  topSpendingCategories: Category[];
  highestSingleExpense?: Expense;
  firstExpenseDate?: string;
  mostRecentExpenseDate?: string;
};

export type Budget = {
  id: number;
  categoryId?: number;
  categoryName?: string;
  month: number;
  year: number;
  limitAmount: number;
};

export type HealthCheck = {
  status: string;
  description?: string;
};

export type HealthReport = {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  checks: Record<string, HealthCheck>;
};

export type BudgetStatus = {
  budgetId?: number;
  categoryId?: number;
  categoryName?: string;
  month: number;
  year: number;
  limitAmount: number;
  spentAmount: number;
  remainingAmount: number;
  isOverBudget: boolean;
};