import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ========== Database Types ==========

export type Category = {
  id: string;
  user_id: string;
  title: string;
  icon: string;
  budget: number;
  color?: string;
  spent?: number;
  created_at: string;
  updated_at: string;
  type: 'income' | 'expense';
};

export type Transaction = {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  description?: string;
  transaction_date: string;
  receipt_url?: string | null;
  created_at: string;
  updated_at: string;
};

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type RecurringTransaction = {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  description: string;
  frequency: RecurringFrequency;
  start_date: string;
  next_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Profile = {
  id: string;
  email: string;
  full_name?: string;
  created_at: string;
  updated_at: string;
};

export type SavingsGoal = {
  id: string;
  user_id: string;
  title: string;
  icon: string;
  color?: string;
  target_amount: number;
  current_amount: number;
  target_date?: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

export type SavingsGoalInput = Omit<
  SavingsGoal,
  'id' | 'user_id' | 'created_at' | 'updated_at' | 'is_archived'
> & { is_archived?: boolean };

export type SavingsGoalUpdate = Partial<Omit<SavingsGoal, 'id' | 'user_id' | 'created_at' | 'updated_at'>>;

// ========== Fixed charges & user settings ==========

export type FixedCharge = {
  id: string;
  user_id: string;
  title: string;
  amount: number;
  /** Jour du mois (1..31) où la charge est prélevée. */
  day_of_month: number;
  icon: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type FixedChargeInput = Omit<FixedCharge, 'id' | 'user_id' | 'created_at' | 'updated_at'>;
export type FixedChargeUpdate = Partial<Omit<FixedCharge, 'id' | 'user_id' | 'created_at' | 'updated_at'>>;

export type UserSettings = {
  user_id: string;
  /** Jour du mois (1..31) où la paie tombe. Null = non configuré. */
  payday: number | null;
  /** Objectif d'épargne mensuel en euros (0 = pas d'objectif). */
  monthly_savings_target: number;
  created_at: string;
  updated_at: string;
};

export type UserSettingsUpdate = Partial<Pick<UserSettings, 'payday' | 'monthly_savings_target'>>;

// ========== Enriched Types (with relations) ==========

export type TransactionWithCategory = Transaction & {
  category?: Category;
};

export type CategoryWithTransactions = Category & {
  transactions?: Transaction[];
};

// ========== Input Types (for creating/updating) ==========

export type CategoryInput = Omit<Category, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'spent'>;

export type CategoryUpdate = Partial<Omit<Category, 'id' | 'user_id' | 'created_at' | 'updated_at'>>;

export type TransactionInput = Omit<Transaction, 'id' | 'user_id' | 'created_at' | 'updated_at'>;

export type TransactionUpdate = Partial<Omit<Transaction, 'id' | 'user_id' | 'created_at' | 'updated_at'>>;

export type RecurringTransactionInput = Omit<RecurringTransaction, 'id' | 'user_id' | 'created_at' | 'updated_at'>;

export type RecurringTransactionUpdate = Partial<Omit<RecurringTransaction, 'id' | 'user_id' | 'created_at' | 'updated_at'>>;

// ========== Error Handling Types ==========

export type ApiError = {
  message: string;
  code?: string;
  details?: unknown;
};

export type ApiResult<T> = {
  data: T | null;
  error: ApiError | null;
};

// ========== Statistics Types ==========

export type DateRange = '7d' | '30d' | 'month' | 'year' | 'all';

export type MonthlyData = {
  month: string;
  income: number;
  expenses: number;
};

export type CategorySpending = {
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  categoryColor?: string;
  amount: number;
  budget: number;
  percentage: number;
};

export type BudgetAlert = {
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  percentage: number;
  severity: 'warning' | 'critical';
  message: string;
};
