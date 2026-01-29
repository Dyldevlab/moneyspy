// hooks/useCategories.ts

import { Category, supabase, CategoryInput, CategoryUpdate } from '@/lib/supabase';
import { handleSupabaseError, logError } from '@/lib/errors';
import { useCallback, useEffect, useState } from 'react';

// Type pour les données retournées par Supabase avec les transactions
type CategoryWithTransactionsData = Omit<Category, 'spent'> & {
  transactions: Array<{ amount: number }>;
};

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) throw new Error('Non authentifié');

      // Récupérer depuis la table 'categories' au lieu de 'category_spending'
      const { data: categoriesData, error: categoriesError } = await supabase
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
        .eq('user_id', user.id)
        .order('created_at', { ascending: true });

      if (categoriesError) throw categoriesError;

      // Calculer le 'spent' à partir des transactions
      const formattedCategories: Category[] = (categoriesData as CategoryWithTransactionsData[] || []).map((cat) => ({
        id: cat.id,
        user_id: cat.user_id,
        title: cat.title,
        icon: cat.icon,
        budget: cat.budget,
        color: cat.color,
        type: cat.type,
        spent: cat.transactions?.reduce(
          (sum, t) => sum + Math.abs(t.amount || 0),
          0
        ) || 0,
        created_at: cat.created_at,
        updated_at: cat.updated_at,
      }));

      setCategories(formattedCategories);
    } catch (err) {
      const appError = handleSupabaseError(err);
      setError(appError.message);
      logError(appError, 'useCategories.fetchCategories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const addCategory = async (category: CategoryInput) => {
    try {
      setError(null);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const { data, error } = await supabase
        .from('categories')
        .insert([{ ...category, user_id: user.id }])
        .select()
        .single();

      if (error) throw error;
      await fetchCategories();
      return data;
    } catch (err) {
      const appError = handleSupabaseError(err);
      setError(appError.message);
      logError(appError, 'useCategories.addCategory');
      throw appError;
    }
  };

  const updateCategory = async (id: string, updates: CategoryUpdate) => {
    try {
      setError(null);
      const { error } = await supabase
        .from('categories')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      await fetchCategories();
    } catch (err) {
      const appError = handleSupabaseError(err);
      setError(appError.message);
      logError(appError, 'useCategories.updateCategory');
      throw appError;
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      setError(null);
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchCategories();
    } catch (err) {
      const appError = handleSupabaseError(err);
      setError(appError.message);
      logError(appError, 'useCategories.deleteCategory');
      throw appError;
    }
  };

  return {
    categories,
    loading,
    error,
    fetchCategories,
    addCategory,
    updateCategory,
    deleteCategory,
  };
}
