import { useAuth } from '@/contexts/AuthContext';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/queryClient';
import {
  RecurringFrequency,
  RecurringTransaction,
  RecurringTransactionInput,
  RecurringTransactionUpdate,
  supabase,
} from '@/lib/supabase';
import { addDays, addMonths, addYears } from '@/utils/date';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// Lock anti-doublon entre instances du hook. Le timeout (30s) garantit
// qu'un crash ou unmount durant un await ne fige pas le lock définitivement.
// Côté DB, l'optimistic concurrency sur next_date protège contre les races cross-device.
const LOCK_TIMEOUT_MS = 30_000;
let processingLock = false;
let lockAcquiredAt = 0;

function acquireProcessingLock(): boolean {
  const now = Date.now();
  if (processingLock && now - lockAcquiredAt < LOCK_TIMEOUT_MS) return false;
  processingLock = true;
  lockAcquiredAt = now;
  return true;
}

function releaseProcessingLock() {
  processingLock = false;
  lockAcquiredAt = 0;
}

async function fetchRecurringFromDB(userId: string): Promise<RecurringTransaction[]> {
  const { data, error } = await supabase
    .from('recurring_transactions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

function calculateNextDate(currentDate: Date, frequency: RecurringFrequency): Date {
  switch (frequency) {
    case 'daily':
      return addDays(currentDate, 1);
    case 'weekly':
      return addDays(currentDate, 7);
    case 'monthly':
      // addMonths clampe au dernier jour du mois cible : 31 janv → 28/29 févr,
      // au lieu du rollover JS qui donnerait le 3 mars.
      return addMonths(currentDate, 1);
    case 'yearly':
      return addYears(currentDate, 1);
  }
}

export function useRecurringTransactions() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [...queryKeys.recurringTransactions, userId ?? 'anon'] as const,
    queryFn: () => fetchRecurringFromDB(userId!),
    enabled: !!userId,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.recurringTransactions });
    queryClient.invalidateQueries({ queryKey: queryKeys.transactions() });
    queryClient.invalidateQueries({ queryKey: queryKeys.categories });
  };

  const addMutation = useMutation({
    mutationFn: async (transaction: RecurringTransactionInput) => {
      if (!userId) throw new Error('Non authentifié');
      const { data, error } = await supabase
        .from('recurring_transactions')
        .insert([{ ...transaction, user_id: userId }])
        .select()
        .single();
      if (error) throw error;
      return data as RecurringTransaction;
    },
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: RecurringTransactionUpdate }) => {
      const { data, error } = await supabase
        .from('recurring_transactions')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as RecurringTransaction;
    },
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('recurring_transactions').delete().eq('id', id);
      if (error) throw error;
      return id;
    },
    onSuccess: invalidate,
  });

  const processRecurringTransactions = async () => {
    if (!userId) return;
    if (!acquireProcessingLock()) return;

    try {
      const { data: freshRecurringTransactions } = await supabase
        .from('recurring_transactions')
        .select('*')
        .eq('user_id', userId)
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
            user_id: userId,
            category_id: rt.category_id,
            amount: rt.amount,
            description: rt.description + ' (Récurrent)',
            transaction_date: nextDate.toISOString(),
          });
          nextDate = calculateNextDate(nextDate, rt.frequency);
        }

        if (insertions.length === 0) continue;

        // Optimistic concurrency : on n'avance next_date que si personne d'autre
        // ne l'a déjà avancé entre-temps (autre device, autre instance, etc.).
        // Si la mise à jour ne touche aucune ligne, on saute l'INSERT pour éviter les doublons.
        const { data: claimed, error: claimError } = await supabase
          .from('recurring_transactions')
          .update({ next_date: nextDate.toISOString() })
          .eq('id', rt.id!)
          .eq('next_date', rt.next_date)
          .select('id');

        if (claimError || !claimed || claimed.length === 0) continue;

        const { error: insertError } = await supabase.from('transactions').insert(insertions);
        if (insertError) {
          console.error('Insert récurrentes échoué, rollback next_date:', insertError);
          await supabase
            .from('recurring_transactions')
            .update({ next_date: rt.next_date })
            .eq('id', rt.id!);
          continue;
        }

        didChange = true;
      }

      if (didChange) {
        invalidate();
      }
    } catch (err) {
      console.error('Erreur lors du traitement des transactions récurrentes:', err);
    } finally {
      releaseProcessingLock();
    }
  };

  return {
    recurringTransactions: data ?? [],
    loading: isLoading,
    error: error ? getErrorMessage(error) : null,
    fetchRecurringTransactions: refetch,
    addRecurringTransaction: (t: RecurringTransactionInput) => addMutation.mutateAsync(t),
    updateRecurringTransaction: (id: string, updates: RecurringTransactionUpdate) =>
      updateMutation.mutateAsync({ id, updates }),
    deleteRecurringTransaction: (id: string) => deleteMutation.mutateAsync(id),
    processRecurringTransactions,
  };
}
