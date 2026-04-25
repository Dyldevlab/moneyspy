import { useTransactions } from '@/hooks/useTransactions';
import type { Category, Transaction } from '@/lib/supabase';
import { useMemo } from 'react';

export type Suggestion = {
  id: string;
  description: string;
  amount: number;
  categoryId: string;
  category?: Category;
  /** Nombre de fois que cette description a été loggée */
  count: number;
};

const MAX_SUGGESTIONS = 8;

/**
 * Retourne des suggestions basées sur l'historique des transactions :
 * - Si query vide : top transactions les plus fréquentes (templates)
 * - Si query : transactions avec description matchant le query
 *
 * Pour l'auto-catégorisation : la suggestion la plus pertinente porte
 * la catégorie utilisée le plus souvent pour cette description.
 */
export function useTransactionSuggestions(query: string, categories: Category[]) {
  const { transactions } = useTransactions();

  return useMemo<Suggestion[]>(() => {
    if (!transactions || transactions.length === 0) return [];

    // Grouper par description normalisée (sans le suffixe "(Récurrent)")
    const groups = new Map<string, Transaction[]>();
    for (const t of transactions) {
      const desc = (t.description || '').replace(' (Récurrent)', '').trim();
      if (!desc || desc.length < 2) continue;
      const key = desc.toLowerCase();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(t);
    }

    const trimmedQuery = query.trim().toLowerCase();

    const suggestions: Suggestion[] = [];
    for (const [key, txList] of groups.entries()) {
      // Filtre par query
      if (trimmedQuery && !key.includes(trimmedQuery)) continue;
      if (txList.length === 0) continue;

      // Catégorie la plus utilisée pour ce libellé
      const categoryCounts = new Map<string, number>();
      for (const t of txList) {
        categoryCounts.set(t.category_id, (categoryCounts.get(t.category_id) || 0) + 1);
      }
      const topCategoryId = Array.from(categoryCounts.entries()).sort(
        (a, b) => b[1] - a[1]
      )[0][0];

      // Montant le plus récent
      const latest = txList.sort(
        (a, b) => new Date(b.transaction_date).getTime() - new Date(a.transaction_date).getTime()
      )[0];

      suggestions.push({
        id: latest.id,
        description: (latest.description || '').replace(' (Récurrent)', ''),
        amount: Math.abs(latest.amount),
        categoryId: topCategoryId,
        category: categories.find((c) => c.id === topCategoryId),
        count: txList.length,
      });
    }

    // Tri : count desc, puis date desc
    suggestions.sort((a, b) => b.count - a.count);

    return suggestions.slice(0, MAX_SUGGESTIONS);
  }, [transactions, query, categories]);
}

/**
 * Pour l'auto-catégorisation : à partir d'une description tapée,
 * retourne la catégorie la plus probable basée sur l'historique.
 */
export function suggestCategoryFor(
  description: string,
  transactions: Transaction[]
): string | null {
  const q = description.trim().toLowerCase();
  if (q.length < 2) return null;

  const categoryCounts = new Map<string, number>();
  for (const t of transactions) {
    const desc = (t.description || '').toLowerCase();
    if (desc.includes(q) || q.includes(desc)) {
      categoryCounts.set(t.category_id, (categoryCounts.get(t.category_id) || 0) + 1);
    }
  }

  if (categoryCounts.size === 0) return null;

  const sorted = Array.from(categoryCounts.entries()).sort((a, b) => b[1] - a[1]);
  return sorted[0][0];
}
