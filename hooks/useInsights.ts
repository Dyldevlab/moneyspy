import { useCategories } from '@/hooks/useCategories';
import { useStatistics } from '@/hooks/useStatistics';
import { useTransactions } from '@/hooks/useTransactions';
import { useMemo } from 'react';

import type { IconSymbol } from '@/components/ui/icon-symbol';

type IconName = React.ComponentProps<typeof IconSymbol>['name'];

export type InsightSeverity = 'good' | 'warning' | 'info';

export type Insight = {
  id: string;
  message: string;
  detail?: string;
  severity: InsightSeverity;
  icon: IconName;
};

const MAX_INSIGHTS = 4;

function formatEuro(value: number): string {
  return `${Math.abs(value).toLocaleString('fr-FR', { maximumFractionDigits: 0 })}€`;
}

export function useInsights(): { insights: Insight[]; loading: boolean } {
  const stats = useStatistics();
  const { transactions, loading: txLoading } = useTransactions();
  const { categories, loading: catLoading } = useCategories();

  const loading = stats.loading || txLoading || catLoading;

  const insights = useMemo<Insight[]>(() => {
    if (loading) return [];
    const out: Insight[] = [];

    // ─── 1. Comparaison dépenses vs mois dernier ───
    if (
      stats.expensesChangePct !== null &&
      isFinite(stats.expensesChangePct) &&
      Math.abs(stats.expensesChangePct) >= 15
    ) {
      const isUp = stats.expensesChangePct > 0;
      out.push({
        id: 'expenses-change',
        severity: isUp ? 'warning' : 'good',
        icon: isUp ? 'arrow.up.right' : 'arrow.down.right',
        message: isUp
          ? `Tu dépenses ${stats.expensesChangePct.toFixed(0)}% de plus ce mois`
          : `Tu dépenses ${Math.abs(stats.expensesChangePct).toFixed(0)}% de moins ce mois`,
        detail: 'vs mois dernier',
      });
    }

    // ─── 2. Projection fin de mois ───
    const now = new Date();
    const dayOfMonth = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

    // Calcul fait sur les transactions du mois courant
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonthTransactions = transactions.filter(
      (t) => new Date(t.transaction_date) >= monthStart
    );
    const monthBalance = currentMonthTransactions.reduce((sum, t) => sum + t.amount, 0);

    if (dayOfMonth >= 5 && dayOfMonth <= daysInMonth - 3) {
      const projectedEnd = (monthBalance / dayOfMonth) * daysInMonth;
      const projectionDelta = projectedEnd - monthBalance;
      // On affiche la projection seulement si elle change significativement le solde
      if (Math.abs(projectionDelta) >= 30) {
        out.push({
          id: 'projection',
          severity: projectedEnd >= 0 ? 'good' : 'warning',
          icon: 'chart.bar.fill',
          message:
            projectedEnd >= 0
              ? `À ce rythme, tu finiras le mois à +${formatEuro(projectedEnd)}`
              : `À ce rythme, tu finiras le mois à -${formatEuro(projectedEnd)}`,
          detail: 'projection basée sur ce mois',
        });
      }
    }

    // ─── 3. Top catégorie de dépenses ───
    const topCategory = stats.categorySpending[0];
    const totalExpenses = stats.expenses;
    if (topCategory && totalExpenses > 0) {
      const share = (topCategory.amount / totalExpenses) * 100;
      if (share >= 30) {
        out.push({
          id: 'top-category',
          severity: 'info',
          icon: 'chart.bar.fill',
          message: `${topCategory.categoryIcon} ${topCategory.categoryName} : ${share.toFixed(0)}% de tes dépenses`,
          detail: `${formatEuro(topCategory.amount)} ce mois`,
        });
      }
    }

    // ─── 4. Restant à dépenser sur les budgets ───
    const expenseCategories = categories.filter((c) => c.type === 'expense');
    const totalBudget = expenseCategories.reduce((sum, c) => sum + (c.budget || 0), 0);
    if (totalBudget > 0 && stats.expenses < totalBudget) {
      const remaining = totalBudget - stats.expenses;
      out.push({
        id: 'remaining-budget',
        severity: 'good',
        icon: 'wallet.pass.fill',
        message: `Il te reste ${formatEuro(remaining)} à dépenser`,
        detail: `sur un budget de ${formatEuro(totalBudget)}`,
      });
    }

    // ─── 5. Encouragement si aucune alerte budget et budget total respecté ───
    if (stats.budgetAlerts.length === 0 && totalBudget > 0 && stats.expenses < totalBudget * 0.8) {
      out.push({
        id: 'on-track',
        severity: 'good',
        icon: 'checkmark.circle.fill',
        message: 'Tu es bien dans tes budgets ce mois',
        detail: 'Continue comme ça',
      });
    }

    return out.slice(0, MAX_INSIGHTS);
  }, [
    loading,
    stats.expensesChangePct,
    stats.categorySpending,
    stats.expenses,
    stats.budgetAlerts,
    transactions,
    categories,
  ]);

  return { insights, loading };
}
