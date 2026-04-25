import { queryKeys } from '@/lib/queryClient';
import { supabase, Transaction, TransactionInput, TransactionUpdate } from '@/lib/supabase';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

async function fetchTransactionsFromDB(categoryId?: string): Promise<Transaction[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Non authentifié');

  let query = supabase
    .from('transactions')
    .select('*')
    .eq('user_id', user.id)
    .order('transaction_date', { ascending: false });

  if (categoryId) {
    query = query.eq('category_id', categoryId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export function useTransactions(categoryId?: string) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.transactions(categoryId);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey,
    queryFn: () => fetchTransactionsFromDB(categoryId),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.transactions() });
    queryClient.invalidateQueries({ queryKey: queryKeys.categories });
  };

  const addMutation = useMutation({
    mutationFn: async (transaction: TransactionInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');
      const { data, error } = await supabase
        .from('transactions')
        .insert([{ ...transaction, user_id: user.id }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: TransactionUpdate }) => {
      const { error } = await supabase.from('transactions').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  return {
    transactions: data ?? [],
    loading: isLoading,
    error: error ? (error as Error).message : null,
    fetchTransactions: refetch,
    addTransaction: (transaction: TransactionInput) => addMutation.mutateAsync(transaction),
    deleteTransaction: (id: string) => deleteMutation.mutateAsync(id),
    updateTransaction: (id: string, updates: TransactionUpdate) =>
      updateMutation.mutateAsync({ id, updates }),
  };
}
