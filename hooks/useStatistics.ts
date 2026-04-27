import { useAuth } from '@/contexts/AuthContext';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/queryClient';
import {
  BudgetAlert,
  Category,
  CategorySpending,
  DateRange,
  MonthlyData,
  supabase,
  Transaction,
} from '@/lib/supabase';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

interface Statistics {
  balance: number;
  income: number;
  expenses: number;
  /** Variation des dépenses vs mois précédent, en pourcentage. Null si aucune donnée le mois dernier. */
  expensesChangePct: number | null;
  /** Variation des revenus vs mois précédent. */
  incomeChangePct: number | null;
  monthlyTrend: MonthlyData[];
  categorySpending: CategorySpending[];
  budgetAlerts: BudgetAlert[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  setDateRange: (range: DateRange) => void;
  currentDateRange: DateRange;
}

function getDateRangeFilter(range: DateRange): Date | null {
  const now = new Date();
  switch (range) {
    case '7d':
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case '30d':
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    case 'month':
      return new Date(now.getFullYear(), now.getMonth(), 1);
    case 'year':
      return new Date(now.getFullYear(), 0, 1);
    case 'all':
      return null;
    default:
      return null;
  }
}

async function fetchTransactionsFromDB(userId: string): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', userId)
    .order('transaction_date', { ascending: false });
  if (error) throw error;
  return data || [];
}

async function fetchCategoriesFromDB(userId: string): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', userId);
  if (error) throw error;
  return data || [];
}

export function useStatistics(): Statistics {
  const queryClient = useQueryClient();
  const { userId } = useAuth();
  const [dateRange, setDateRange] = useState<DateRange>('month');

  const transactionsQuery = useQuery({
    queryKey: [...queryKeys.transactions(), userId ?? 'anon'] as const,
    queryFn: () => fetchTransactionsFromDB(userId!),
    enabled: !!userId,
  });

  const categoriesQuery = useQuery({
    queryKey: [...queryKeys.categoriesRaw, userId ?? 'anon'] as const,
    queryFn: () => fetchCategoriesFromDB(userId!),
    enabled: !!userId,
  });

  const transactions = transactionsQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const loading = transactionsQuery.isLoading || categoriesQuery.isLoading;
  const error = transactionsQuery.error
    ? getErrorMessage(transactionsQuery.error)
    : categoriesQuery.error
    ? getErrorMessage(categoriesQuery.error)
    : null;

  const filteredTransactions = useMemo(() => {
    const startDate = getDateRangeFilter(dateRange);
    if (!startDate) return transactions;
    return transactions.filter(t => new Date(t.transaction_date) >= startDate);
  }, [transactions, dateRange]);

  const balance = useMemo(
    () => filteredTransactions.reduce((sum, t) => sum + (t.amount || 0), 0),
    [filteredTransactions]
  );

  const income = useMemo(
    () =>
      filteredTransactions.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactions]
  );

  const expenses = useMemo(
    () =>
      Math.abs(
        filteredTransactions.filter(t => t.amount < 0).reduce((sum, t) => sum + t.amount, 0)
      ),
    [filteredTransactions]
  );

  // ─── Comparaison mois courant vs mois précédent ───
  const { incomeChangePct, expensesChangePct } = useMemo(() => {
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthEnd = currentMonthStart;

    let currentIncome = 0;
    let currentExpenses = 0;
    let prevIncome = 0;
    let prevExpenses = 0;

    for (const t of transactions) {
      const d = new Date(t.transaction_date);
      if (d >= currentMonthStart && d <= now) {
        if (t.amount > 0) currentIncome += t.amount;
        else currentExpenses += Math.abs(t.amount);
      } else if (d >= prevMonthStart && d < prevMonthEnd) {
        if (t.amount > 0) prevIncome += t.amount;
        else prevExpenses += Math.abs(t.amount);
      }
    }

    const computePct = (current: number, prev: number): number | null => {
      if (prev === 0) return null;
      return ((current - prev) / prev) * 100;
    };

    return {
      incomeChangePct: computePct(currentIncome, prevIncome),
      expensesChangePct: computePct(currentExpenses, prevExpenses),
    };
  }, [transactions]);

  const monthlyTrend = useMemo(() => {
    const now = new Date();
    const months: MonthlyData[] = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStr = date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
      const monthTransactions = transactions.filter(t => {
        const tDate = new Date(t.transaction_date);
        return (
          tDate.getMonth() === date.getMonth() && tDate.getFullYear() === date.getFullYear()
        );
      });
      const monthIncome = monthTransactions
        .filter(t => t.amount > 0)
        .reduce((sum, t) => sum + t.amount, 0);
      const monthExpenses = Math.abs(
        monthTransactions.filter(t => t.amount < 0).reduce((sum, t) => sum + t.amount, 0)
      );
      months.push({ month: monthStr, income: monthIncome, expenses: monthExpenses });
    }
    return months;
  }, [transactions]);

  const categorySpending = useMemo(() => {
    const spendingMap = new Map<string, number>();
    filteredTransactions
      .filter(t => t.amount < 0)
      .forEach(t => {
        const current = spendingMap.get(t.category_id) || 0;
        spendingMap.set(t.category_id, current + Math.abs(t.amount));
      });

    const result: CategorySpending[] = [];
    spendingMap.forEach((amount, categoryId) => {
      const category = categories.find(c => c.id === categoryId);
      if (category) {
        const percentage = category.budget > 0 ? (amount / category.budget) * 100 : 0;
        result.push({
          categoryId,
          categoryName: category.title,
          categoryIcon: category.icon,
          categoryColor: category.color,
          amount,
          budget: category.budget,
          percentage,
        });
      }
    });
    return result.sort((a, b) => b.amount - a.amount);
  }, [filteredTransactions, categories]);

  const budgetAlerts = useMemo(() => {
    const alerts: BudgetAlert[] = [];
    categorySpending.forEach(cat => {
      if (cat.percentage >= 80) {
        alerts.push({
          categoryId: cat.categoryId,
          categoryName: cat.categoryName,
          categoryIcon: cat.categoryIcon,
          percentage: cat.percentage,
          severity: cat.percentage >= 100 ? 'critical' : 'warning',
          message:
            cat.percentage >= 100
              ? `Budget dépassé de ${(cat.percentage - 100).toFixed(0)}% !`
              : `${cat.percentage.toFixed(0)}% du budget utilisé`,
        });
      }
    });
    return alerts;
  }, [categorySpending]);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.categoriesRaw }),
    ]);
  };

  return {
    balance,
    income,
    expenses,
    incomeChangePct,
    expensesChangePct,
    monthlyTrend,
    categorySpending,
    budgetAlerts,
    loading,
    error,
    refresh,
    setDateRange,
    currentDateRange: dateRange,
  };
}
