import { queryKeys } from '@/lib/queryClient';
import {
  RecurringFrequency,
  RecurringTransaction,
  RecurringTransactionInput,
  RecurringTransactionUpdate,
  supabase,
} from '@/lib/supabase';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// Lock partagé entre toutes les instances du hook pour éviter les doublons
// quand plusieurs écrans déclenchent processRecurringTransactions en parallèle
let processingLock = false;

async function fetchRecurringFromDB(): Promise<RecurringTransaction[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Non authentifié');
  const { data, error } = await supabase
    .from('recurring_transactions')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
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

export function useRecurringTransactions() {
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.recurringTransactions,
    queryFn: fetchRecurringFromDB,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.recurringTransactions });
    queryClient.invalidateQueries({ queryKey: queryKeys.transactions() });
    queryClient.invalidateQueries({ queryKey: queryKeys.categories });
  };

  const addMutation = useMutation({
    mutationFn: async (transaction: RecurringTransactionInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');
      const { data, error } = await supabase
        .from('recurring_transactions')
        .insert([{ ...transaction, user_id: user.id }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: RecurringTransactionUpdate }) => {
      const { error } = await supabase
        .from('recurring_transactions')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('recurring_transactions').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const processRecurringTransactions = async () => {
    if (processingLock) return;
    processingLock = true;

    try {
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

      let didChange = false;

      for (const rt of dueTransactions) {
        // Rattraper toutes les périodes manquées
        let nextDate = new Date(rt.next_date);
        const insertions: Array<Record<string, unknown>> = [];

        while (nextDate <= now) {
          insertions.push({
            user_id: user.id,
            category_id: rt.category_id,
            amount: rt.amount,
            description: rt.description + ' (Récurrent)',
            transaction_date: nextDate.toISOString(),
          });
          nextDate = calculateNextDate(nextDate, rt.frequency);
        }

        if (insertions.length > 0) {
          await supabase.from('transactions').insert(insertions);
          await supabase
            .from('recurring_transactions')
            .update({ next_date: nextDate.toISOString() })
            .eq('id', rt.id!);
          didChange = true;
        }
      }

      if (didChange) {
        invalidate();
      }
    } catch (err) {
      console.error('Erreur lors du traitement des transactions récurrentes:', err);
    } finally {
      processingLock = false;
    }
  };

  return {
    recurringTransactions: data ?? [],
    loading: isLoading,
    error: error ? (error as Error).message : null,
    fetchRecurringTransactions: refetch,
    addRecurringTransaction: (t: RecurringTransactionInput) => addMutation.mutateAsync(t),
    updateRecurringTransaction: (id: string, updates: RecurringTransactionUpdate) =>
      updateMutation.mutateAsync({ id, updates }),
    deleteRecurringTransaction: (id: string) => deleteMutation.mutateAsync(id),
    processRecurringTransactions,
  };
}
