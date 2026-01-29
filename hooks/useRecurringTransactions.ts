import {
  supabase,
  RecurringTransaction,
  RecurringTransactionInput,
  RecurringTransactionUpdate,
  RecurringFrequency
} from '@/lib/supabase';
import { useState, useEffect } from 'react';

export function useRecurringTransactions() {
  const [recurringTransactions, setRecurringTransactions] = useState<RecurringTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRecurringTransactions();
  }, []);

  const fetchRecurringTransactions = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) throw new Error('Non authentifié');

      const { data, error } = await supabase
        .from('recurring_transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRecurringTransactions(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  };

  const addRecurringTransaction = async (transaction: RecurringTransactionInput) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const { data, error } = await supabase
        .from('recurring_transactions')
        .insert([{ ...transaction, user_id: user.id }])
        .select()
        .single();

      if (error) throw error;
      await fetchRecurringTransactions();
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
      throw err;
    }
  };

  const updateRecurringTransaction = async (id: string, updates: RecurringTransactionUpdate) => {
    try {
      const { error } = await supabase
        .from('recurring_transactions')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      await fetchRecurringTransactions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
      throw err;
    }
  };

  const deleteRecurringTransaction = async (id: string) => {
    try {
      const { error } = await supabase
        .from('recurring_transactions')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchRecurringTransactions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
      throw err;
    }
  };

  const processRecurringTransactions = async () => {
    try {
      // Récupérer les données fraîches depuis Supabase
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: freshRecurringTransactions } = await supabase
        .from('recurring_transactions')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (!freshRecurringTransactions) return;

      const now = new Date();
      const dueTransactions = freshRecurringTransactions.filter(
        rt => new Date(rt.next_date) <= now
      );

      for (const rt of dueTransactions) {
        // Créer la transaction
        await supabase.from('transactions').insert([{
          user_id: user.id,
          category_id: rt.category_id,
          amount: rt.amount,
          description: rt.description + ' (Récurrent)',
          transaction_date: new Date().toISOString(),
        }]);

        // Calculer la prochaine date
        const nextDate = calculateNextDate(new Date(rt.next_date), rt.frequency);

        await updateRecurringTransaction(rt.id!, {
          next_date: nextDate.toISOString(),
        });
      }
    } catch (err) {
      console.error('Erreur lors du traitement des transactions récurrentes:', err);
    }
  };

  return {
    recurringTransactions,
    loading,
    error,
    fetchRecurringTransactions,
    addRecurringTransaction,
    updateRecurringTransaction,
    deleteRecurringTransaction,
    processRecurringTransactions,
  };
}

function calculateNextDate(currentDate: Date, frequency: RecurringFrequency): Date {
  const next = new Date(currentDate);

  switch (frequency) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    case 'yearly':
      next.setFullYear(next.getFullYear() + 1);
      break;
  }

  return next;
}
