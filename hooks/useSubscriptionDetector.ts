import { useRecurringTransactions } from '@/hooks/useRecurringTransactions';
import { useTransactions } from '@/hooks/useTransactions';
import { Transaction } from '@/lib/supabase';
import { useMemo } from 'react';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const LOOKBACK_DAYS = 90;
/** Tolérance sur le delta de jours d'un cycle mensuel (pour 28..32 → cycle ≈ 30). */
const MONTHLY_INTERVAL_DAYS = 30;
const INTERVAL_TOLERANCE_DAYS = 5;
/** Variation relative max sur les montants pour considérer une récurrence stable. */
const AMOUNT_VARIATION_MAX = 0.08;

export type SubscriptionCandidate = {
  /** Description normalisée (clé d'agrégation). */
  key: string;
  /** Description la plus représentative (la plus longue parmi les occurrences). */
  displayName: string;
  /** Catégorie majoritaire (par fréquence). */
  categoryId: string;
  /** Montant moyen (en valeur signée, donc négatif pour une dépense). */
  avgAmount: number;
  /** Jour du mois moyen où la charge tombe. */
  avgDayOfMonth: number;
  /** Nombre d'occurrences détectées. */
  occurrences: number;
  /** Intervalle moyen en jours entre deux occurrences. */
  avgIntervalDays: number;
  /** Date de la dernière occurrence. */
  lastDate: string;
};

function normalizeDescription(desc: string | null | undefined): string {
  if (!desc) return '';
  return desc
    .toLowerCase()
    .replace(/\s*\(récurrent\)\s*/i, '')
    .replace(/\d+/g, '') // retire les chiffres (numéros de série, dates)
    .replace(/[^a-z\sàâäéèêëïîôöùûüÿñç]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function meanIntervalDays(sortedDates: number[]): number {
  if (sortedDates.length < 2) return 0;
  const intervals: number[] = [];
  for (let i = 1; i < sortedDates.length; i++) {
    intervals.push((sortedDates[i] - sortedDates[i - 1]) / MS_PER_DAY);
  }
  return intervals.reduce((sum, n) => sum + n, 0) / intervals.length;
}

/**
 * Coefficient de variation = écart-type / moyenne. Plus c'est petit, plus la série est régulière.
 */
function coefficientOfVariation(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  if (mean === 0) return Number.POSITIVE_INFINITY;
  const variance =
    values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance) / Math.abs(mean);
}

export function useSubscriptionDetector(): {
  candidates: SubscriptionCandidate[];
  loading: boolean;
} {
  const { transactions, loading: txLoading } = useTransactions();
  const { recurringTransactions, loading: recurLoading } = useRecurringTransactions();

  const candidates = useMemo<SubscriptionCandidate[]>(() => {
    if (txLoading) return [];

    const now = Date.now();
    const cutoff = now - LOOKBACK_DAYS * MS_PER_DAY;

    // On ne considère que les dépenses récentes, et on exclut celles qui sont
    // déjà étiquetées (Récurrent) — elles viennent d'une recurring transaction.
    const eligible = transactions.filter((t) => {
      const ts = new Date(t.transaction_date).getTime();
      return (
        ts >= cutoff &&
        t.amount < 0 &&
        !(t.description?.includes('(Récurrent)'))
      );
    });

    // Groupage par description normalisée
    const groups = new Map<string, Transaction[]>();
    for (const tx of eligible) {
      const key = normalizeDescription(tx.description);
      if (!key || key.length < 3) continue;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(tx);
    }

    // Set des clés déjà couvertes par une recurring transaction
    const existingRecurringKeys = new Set(
      recurringTransactions
        .filter((r) => r.is_active)
        .map((r) => normalizeDescription(r.description))
        .filter((k) => k.length >= 3)
    );

    const result: SubscriptionCandidate[] = [];

    groups.forEach((items, key) => {
      if (items.length < 2) return;
      if (existingRecurringKeys.has(key)) return;

      const sortedByDate = [...items].sort(
        (a, b) =>
          new Date(a.transaction_date).getTime() -
          new Date(b.transaction_date).getTime()
      );
      const dates = sortedByDate.map((t) => new Date(t.transaction_date).getTime());
      const amounts = sortedByDate.map((t) => Math.abs(t.amount));

      const avgInterval = meanIntervalDays(dates);
      const intervalOK =
        Math.abs(avgInterval - MONTHLY_INTERVAL_DAYS) <= INTERVAL_TOLERANCE_DAYS;
      const amountStable = coefficientOfVariation(amounts) <= AMOUNT_VARIATION_MAX;
      if (!intervalOK || !amountStable) return;

      // Catégorie majoritaire
      const categoryCounts = new Map<string, number>();
      sortedByDate.forEach((t) => {
        categoryCounts.set(t.category_id, (categoryCounts.get(t.category_id) ?? 0) + 1);
      });
      const dominantCategoryId = Array.from(categoryCounts.entries()).sort(
        (a, b) => b[1] - a[1]
      )[0][0];

      // Display name : la description originale la plus longue (souvent la plus précise)
      const displayName = sortedByDate
        .map((t) => t.description || '')
        .reduce(
          (longest, candidate) => (candidate.length > longest.length ? candidate : longest),
          ''
        );

      const avgAmount = amounts.reduce((sum, n) => sum + n, 0) / amounts.length;
      const avgDayOfMonth = Math.round(
        sortedByDate.reduce(
          (sum, t) => sum + new Date(t.transaction_date).getDate(),
          0
        ) / sortedByDate.length
      );

      result.push({
        key,
        displayName: displayName || key,
        categoryId: dominantCategoryId,
        avgAmount: -avgAmount, // signed (dépense)
        avgDayOfMonth,
        occurrences: sortedByDate.length,
        avgIntervalDays: avgInterval,
        lastDate: sortedByDate[sortedByDate.length - 1].transaction_date,
      });
    });

    // Trie par montant absolu décroissant — on montre d'abord les plus impactants
    return result.sort((a, b) => Math.abs(b.avgAmount) - Math.abs(a.avgAmount));
  }, [transactions, recurringTransactions, txLoading]);

  return { candidates, loading: txLoading || recurLoading };
}
