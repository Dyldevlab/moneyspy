import { useAuth } from '@/contexts/AuthContext';
import { validateAmount } from '@/lib/errors';
import { queryKeys } from '@/lib/queryClient';
import { uploadReceipt } from '@/lib/receiptStorage';
import { Category, RecurringFrequency, supabase } from '@/lib/supabase';
import { useMutation, useQueryClient } from '@tanstack/react-query';

type CreateTransactionParams = {
  category: Category;
  amount: number;
  description: string;
  transactionDate: Date;
  receiptUri?: string | null;
};

type CreateRecurringParams = {
  category: Category;
  amount: number;
  description: string;
  frequency: RecurringFrequency;
};

function signedAmount(category: Category, amount: number): number {
  return category.type === 'expense' ? -Math.abs(amount) : Math.abs(amount);
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();
  const requireUserId = (): string => {
    if (!userId) throw new Error('Non authentifié');
    return userId;
  };

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.transactions() });
    queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    queryClient.invalidateQueries({ queryKey: queryKeys.recurringTransactions });
  };

  const createTransaction = useMutation({
    mutationFn: async ({
      category,
      amount,
      description,
      transactionDate,
      receiptUri,
    }: CreateTransactionParams): Promise<{ receiptUploaded: boolean | null }> => {
      validateAmount(amount);
      const uid = requireUserId();
      const { data, error } = await supabase
        .from('transactions')
        .insert({
          user_id: uid,
          category_id: category.id,
          amount: signedAmount(category, amount),
          description: description || `Transaction ${category.title}`,
          transaction_date: transactionDate.toISOString(),
        })
        .select()
        .single();
      if (error) throw error;

      // Upload optionnel du ticket : non bloquant. On stocke le path Supabase Storage
      // dans receipt_url (et non une URL signée) car les URL signées expirent.
      // L'URL est régénérée à l'affichage via resolveReceiptSignedUrl.
      if (!receiptUri || !data?.id) return { receiptUploaded: null };

      const receiptPath = await uploadReceipt(receiptUri, data.id, uid);
      if (!receiptPath) return { receiptUploaded: false };

      const { error: updateError } = await supabase
        .from('transactions')
        .update({ receipt_url: receiptPath })
        .eq('id', data.id);
      return { receiptUploaded: !updateError };
    },
    onSuccess: invalidate,
  });

  const createRecurring = useMutation({
    mutationFn: async ({ category, amount, description, frequency }: CreateRecurringParams) => {
      validateAmount(amount);
      const uid = requireUserId();
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('recurring_transactions')
        .insert({
          user_id: uid,
          category_id: category.id,
          amount: signedAmount(category, amount),
          description: description || `Transaction ${category.title}`,
          frequency,
          start_date: now,
          next_date: now,
          is_active: true,
        });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  return {
    createTransaction: createTransaction.mutateAsync,
    createRecurring: createRecurring.mutateAsync,
    isCreating: createTransaction.isPending || createRecurring.isPending,
  };
}
