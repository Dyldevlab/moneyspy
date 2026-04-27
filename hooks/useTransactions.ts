import { useAuth } from '@/contexts/AuthContext';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys, TRANSACTIONS_PAGE_SIZE } from '@/lib/queryClient';
import { supabase, Transaction, TransactionInput, TransactionUpdate } from '@/lib/supabase';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

async function fetchTransactionsFromDB(
  userId: string,
  categoryId?: string,
  limit: number = TRANSACTIONS_PAGE_SIZE
): Promise<Transaction[]> {
  let query = supabase
    .from('transactions')
    .select('*')
    .eq('user_id', userId)
    .order('transaction_date', { ascending: false })
    .limit(limit);

  if (categoryId) {
    query = query.eq('category_id', categoryId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export function useTransactions(categoryId?: string, limit: number = TRANSACTIONS_PAGE_SIZE) {
  const queryClient = useQueryClient();
  const { userId } = useAuth();
  const queryKey = [...queryKeys.transactions(categoryId), userId ?? 'anon', limit] as const;

  const { data, isLoading, error, refetch } = useQuery({
    queryKey,
    queryFn: () => fetchTransactionsFromDB(userId!, categoryId, limit),
    enabled: !!userId,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.transactions() });
    queryClient.invalidateQueries({ queryKey: queryKeys.categories });
  };

  const addMutation = useMutation({
    mutationFn: async (transaction: TransactionInput) => {
      if (!userId) throw new Error('Non authentifié');
      const { data, error } = await supabase
        .from('transactions')
        .insert([{ ...transaction, user_id: userId }])
        .select()
        .single();
      if (error) throw error;
      return data as Transaction;
    },
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) throw error;
      return id;
    },
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: TransactionUpdate }) => {
      const { data, error } = await supabase
        .from('transactions')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Transaction;
    },
    onSuccess: invalidate,
  });

  return {
    transactions: data ?? [],
    loading: isLoading,
    error: error ? getErrorMessage(error) : null,
    fetchTransactions: refetch,
    addTransaction: (transaction: TransactionInput) => addMutation.mutateAsync(transaction),
    deleteTransaction: (id: string) => deleteMutation.mutateAsync(id),
    updateTransaction: (id: string, updates: TransactionUpdate) =>
      updateMutation.mutateAsync({ id, updates }),
  };
}
