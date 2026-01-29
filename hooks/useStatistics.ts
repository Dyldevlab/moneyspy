import {
  supabase,
  Transaction,
  Category,
  DateRange,
  MonthlyData,
  CategorySpending,
  BudgetAlert
} from '@/lib/supabase';
import { useEffect, useMemo, useState } from 'react';

interface Statistics {
  balance: number;
  income: number;
  expenses: number;
  monthlyTrend: MonthlyData[];
  categorySpending: CategorySpending[];
  budgetAlerts: BudgetAlert[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  setDateRange: (range: DateRange) => void;
  currentDateRange: DateRange;
}

// Fonction helper pour filtrer par date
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

export function useStatistics(): Statistics {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<DateRange>('month');

  const fetchData = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) throw new Error('Non authentifié');

      // Récupérer toutes les transactions
      const { data: transactionsData, error: transError } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('transaction_date', { ascending: false });

      if (transError) throw transError;

      // Récupérer toutes les catégories
      const { data: categoriesData, error: catError } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', user.id);

      if (catError) throw catError;

      setTransactions(transactionsData || []);
      setCategories(categoriesData || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filtrer les transactions selon la plage de dates
  const filteredTransactions = useMemo(() => {
    const startDate = getDateRangeFilter(dateRange);

    if (!startDate) return transactions;

    return transactions.filter(t => {
      const tDate = new Date(t.transaction_date);
      return tDate >= startDate;
    });
  }, [transactions, dateRange]);

  // Calcul du solde total
  const balance = useMemo(() => {
    return filteredTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
  }, [filteredTransactions]);

  // Calcul du total des revenus (montants positifs)
  const income = useMemo(() => {
    return filteredTransactions
      .filter(t => t.amount > 0)
      .reduce((sum, t) => sum + t.amount, 0);
  }, [filteredTransactions]);

  // Calcul du total des dépenses (valeur absolue des montants négatifs)
  const expenses = useMemo(() => {
    return Math.abs(
      filteredTransactions
        .filter(t => t.amount < 0)
        .reduce((sum, t) => sum + t.amount, 0)
    );
  }, [filteredTransactions]);

  // Tendance mensuelle (6 derniers mois)
  const monthlyTrend = useMemo(() => {
    const now = new Date();
    const months: MonthlyData[] = [];

    // Générer les 6 derniers mois
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStr = date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });

      // Filtrer les transactions de ce mois
      const monthTransactions = transactions.filter(t => {
        const tDate = new Date(t.transaction_date);
        return tDate.getMonth() === date.getMonth() &&
               tDate.getFullYear() === date.getFullYear();
      });

      const monthIncome = monthTransactions
        .filter(t => t.amount > 0)
        .reduce((sum, t) => sum + t.amount, 0);

      const monthExpenses = Math.abs(
        monthTransactions
          .filter(t => t.amount < 0)
          .reduce((sum, t) => sum + t.amount, 0)
      );

      months.push({
        month: monthStr,
        income: monthIncome,
        expenses: monthExpenses,
      });
    }

    return months;
  }, [transactions]);

  // Dépenses par catégorie (utilise les transactions filtrées pour les stats actuelles)
  const categorySpending = useMemo(() => {
    const spendingMap = new Map<string, number>();

    // Calculer les dépenses par catégorie
    filteredTransactions
      .filter(t => t.amount < 0) // Seulement les dépenses
      .forEach(t => {
        const current = spendingMap.get(t.category_id) || 0;
        spendingMap.set(t.category_id, current + Math.abs(t.amount));
      });

    // Créer le résultat avec les infos des catégories
    const result: CategorySpending[] = [];

    spendingMap.forEach((amount, categoryId) => {
      const category = categories.find(c => c.id === categoryId);
      if (category) {
        const percentage = category.budget > 0
          ? (amount / category.budget) * 100
          : 0;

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

    // Trier par montant décroissant
    return result.sort((a, b) => b.amount - a.amount);
  }, [filteredTransactions, categories]);

  // Alertes budget (catégories dépassant 80% du budget)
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
          message: cat.percentage >= 100
            ? `Budget dépassé de ${(cat.percentage - 100).toFixed(0)}% !`
            : `${cat.percentage.toFixed(0)}% du budget utilisé`,
        });
      }
    });

    return alerts;
  }, [categorySpending]);

  return {
    balance,
    income,
    expenses,
    monthlyTrend,
    categorySpending,
    budgetAlerts,
    loading,
    error,
    refresh: fetchData,
    setDateRange,
    currentDateRange: dateRange,
  };
}
