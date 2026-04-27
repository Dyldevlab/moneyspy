import { useAuth } from '@/contexts/AuthContext';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/queryClient';
import { SavingsGoal, SavingsGoalInput, SavingsGoalUpdate, supabase } from '@/lib/supabase';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

async function fetchGoals(userId: string): Promise<SavingsGoal[]> {
  const { data, error } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('user_id', userId)
    .eq('is_archived', false)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export function useSavingsGoals() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [...queryKeys.savingsGoals, userId ?? 'anon'] as const,
    queryFn: () => fetchGoals(userId!),
    enabled: !!userId,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.savingsGoals });

  const addGoal = useMutation({
    mutationFn: async (goal: SavingsGoalInput) => {
      if (!userId) throw new Error('Non authentifié');
      const { data, error } = await supabase
        .from('savings_goals')
        .insert([{ ...goal, user_id: userId }])
        .select()
        .single();
      if (error) throw error;
      return data as SavingsGoal;
    },
    onSuccess: invalidate,
  });

  const updateGoal = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: SavingsGoalUpdate }) => {
      const { data, error } = await supabase
        .from('savings_goals')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as SavingsGoal;
    },
    onSuccess: invalidate,
  });

  const deleteGoal = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('savings_goals').delete().eq('id', id);
      if (error) throw error;
      return id;
    },
    onSuccess: invalidate,
  });

  const addContribution = async (id: string, amount: number) => {
    const goal = (data || []).find((g) => g.id === id);
    if (!goal) return;
    await updateGoal.mutateAsync({
      id,
      updates: { current_amount: Math.max(0, goal.current_amount + amount) },
    });
  };

  return {
    goals: data ?? [],
    loading: isLoading,
    error: error ? getErrorMessage(error) : null,
    refresh: refetch,
    addGoal: (goal: SavingsGoalInput) => addGoal.mutateAsync(goal),
    updateGoal: (id: string, updates: SavingsGoalUpdate) =>
      updateGoal.mutateAsync({ id, updates }),
    deleteGoal: (id: string) => deleteGoal.mutateAsync(id),
    addContribution,
  };
}
