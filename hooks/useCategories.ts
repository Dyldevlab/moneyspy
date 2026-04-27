import { useAuth } from '@/contexts/AuthContext';
import { handleSupabaseError, logError } from '@/lib/errors';
import { queryKeys } from '@/lib/queryClient';
import { Category, CategoryInput, CategoryUpdate, supabase } from '@/lib/supabase';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

type CategoryWithTransactionsData = Omit<Category, 'spent'> & {
  transactions: Array<{ amount: number }>;
};

async function fetchCategoriesFromDB(userId: string): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select(`
      id,
      user_id,
      title,
      icon,
      budget,
      color,
      type,
      created_at,
      updated_at,
      transactions(amount)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) throw error;

  return ((data as CategoryWithTransactionsData[]) || []).map((cat) => ({
    id: cat.id,
    user_id: cat.user_id,
    title: cat.title,
    icon: cat.icon,
    budget: cat.budget,
    color: cat.color,
    type: cat.type,
    spent: cat.transactions?.reduce((sum, t) => sum + Math.abs(t.amount || 0), 0) || 0,
    created_at: cat.created_at,
    updated_at: cat.updated_at,
  }));
}

export function useCategories() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [...queryKeys.categories, userId ?? 'anon'] as const,
    queryFn: () => fetchCategoriesFromDB(userId!),
    enabled: !!userId,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.categories });
    queryClient.invalidateQueries({ queryKey: queryKeys.transactions() });
  };

  const addMutation = useMutation({
    mutationFn: async (category: CategoryInput) => {
      if (!userId) throw new Error('Non authentifié');
      const { data, error } = await supabase
        .from('categories')
        .insert([{ ...category, user_id: userId }])
        .select()
        .single();
      if (error) throw error;
      return data as Category;
    },
    onSuccess: invalidate,
    onError: (err) => logError(handleSupabaseError(err), 'useCategories.addCategory'),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: CategoryUpdate }) => {
      const { data, error } = await supabase
        .from('categories')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Category;
    },
    onSuccess: invalidate,
    onError: (err) => logError(handleSupabaseError(err), 'useCategories.updateCategory'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
      return id;
    },
    onSuccess: invalidate,
    onError: (err) => logError(handleSupabaseError(err), 'useCategories.deleteCategory'),
  });

  return {
    categories: data ?? [],
    loading: isLoading,
    error: error ? handleSupabaseError(error).message : null,
    fetchCategories: refetch,
    addCategory: (category: CategoryInput) => addMutation.mutateAsync(category),
    updateCategory: (id: string, updates: CategoryUpdate) =>
      updateMutation.mutateAsync({ id, updates }),
    deleteCategory: (id: string) => deleteMutation.mutateAsync(id),
  };
}
