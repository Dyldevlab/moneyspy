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

async function getUserId(): Promise<string> {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user) throw new Error('Non authentifié');
  return user.id;
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();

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
    }: CreateTransactionParams) => {
      const userId = await getUserId();
      const { data, error } = await supabase
        .from('transactions')
        .insert({
          user_id: userId,
          category_id: category.id,
          amount: signedAmount(category, amount),
          description: description || `Transaction ${category.title}`,
          transaction_date: transactionDate.toISOString(),
        })
        .select()
        .single();
      if (error) throw error;

      // Upload optionnel du ticket : non bloquant, en best-effort
      if (receiptUri && data?.id) {
        const receiptUrl = await uploadReceipt(receiptUri, data.id);
        if (receiptUrl) {
          await supabase
            .from('transactions')
            .update({ receipt_url: receiptUrl })
            .eq('id', data.id);
        }
      }
    },
    onSuccess: invalidate,
  });

  const createRecurring = useMutation({
    mutationFn: async ({ category, amount, description, frequency }: CreateRecurringParams) => {
      const userId = await getUserId();
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('recurring_transactions')
        .insert({
          user_id: userId,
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
