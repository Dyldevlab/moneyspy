import { useCategories } from '@/hooks/useCategories';
import { useTransactions } from '@/hooks/useTransactions';
import { startOfDay } from '@/utils/date';
import { useMemo } from 'react';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type WeeklyRecap = {
  /** Total dépensé cette semaine. */
  totalSpent: number;
  /** Total dépensé la semaine précédente (pour comparaison). */
  previousWeekSpent: number;
  /** Variation en % entre les deux semaines. Null si la semaine d'avant = 0. */
  changePct: number | null;
  /** Total revenus cette semaine. */
  totalIncome: number;
  /** Solde net (income - spent). */
  net: number;
  /** Nombre de transactions cette semaine. */
  transactionCount: number;
  /** Top 3 catégories par dépense. */
  topCategories: Array<{
    categoryId: string;
    name: string;
    icon: string;
    amount: number;
    color?: string;
  }>;
  /** Top 3 transactions individuelles par montant absolu. */
  topTransactions: Array<{
    id: string;
    description: string;
    amount: number;
    icon: string;
    date: string;
  }>;
  /** Date de début de la semaine considérée (lundi). */
  weekStart: Date;
  /** Date de fin (dimanche). */
  weekEnd: Date;
  loading: boolean;
};

/**
 * Renvoie le lundi 00:00 de la semaine contenant `date`.
 */
function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0 = dimanche, 1 = lundi
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function useWeeklyRecap(): WeeklyRecap {
  const { transactions, loading: txLoading } = useTransactions();
  const { categories, loading: catLoading } = useCategories();

  return useMemo(() => {
    const now = new Date();
    const weekStart = getMondayOfWeek(now);
    const weekEnd = new Date(weekStart.getTime() + 7 * MS_PER_DAY - 1);
    const prevWeekStart = new Date(weekStart.getTime() - 7 * MS_PER_DAY);

    let totalSpent = 0;
    let previousWeekSpent = 0;
    let totalIncome = 0;
    let transactionCount = 0;

    const categoryAmounts = new Map<string, number>();
    const weekTransactions: typeof transactions = [];

    for (const t of transactions) {
      const ts = new Date(t.transaction_date).getTime();
      if (ts >= weekStart.getTime() && ts <= weekEnd.getTime()) {
        transactionCount += 1;
        weekTransactions.push(t);
        if (t.amount < 0) {
          totalSpent += Math.abs(t.amount);
          const current = categoryAmounts.get(t.category_id) ?? 0;
          categoryAmounts.set(t.category_id, current + Math.abs(t.amount));
        } else {
          totalIncome += t.amount;
        }
      } else if (
        ts >= prevWeekStart.getTime() &&
        ts < weekStart.getTime() &&
        t.amount < 0
      ) {
        previousWeekSpent += Math.abs(t.amount);
      }
    }

    const changePct =
      previousWeekSpent === 0
        ? null
        : ((totalSpent - previousWeekSpent) / previousWeekSpent) * 100;

    const topCategories = Array.from(categoryAmounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([categoryId, amount]) => {
        const cat = categories.find((c) => c.id === categoryId);
        return {
          categoryId,
          name: cat?.title ?? 'Inconnue',
          icon: cat?.icon ?? '💸',
          color: cat?.color,
          amount,
        };
      });

    const topTransactions = weekTransactions
      .filter((t) => t.amount < 0)
      .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))
      .slice(0, 3)
      .map((t) => {
        const cat = categories.find((c) => c.id === t.category_id);
        return {
          id: t.id,
          description: t.description?.replace(' (Récurrent)', '') || 'Sans description',
          amount: t.amount,
          icon: cat?.icon ?? '💸',
          date: t.transaction_date,
        };
      });

    return {
      totalSpent,
      previousWeekSpent,
      changePct,
      totalIncome,
      net: totalIncome - totalSpent,
      transactionCount,
      topCategories,
      topTransactions,
      weekStart,
      weekEnd,
      loading: txLoading || catLoading,
    };
  }, [transactions, categories, txLoading, catLoading]);
}
