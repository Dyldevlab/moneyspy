import { queryKeys } from '@/lib/queryClient';
import { SavingsGoal, SavingsGoalInput, SavingsGoalUpdate, supabase } from '@/lib/supabase';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

async function fetchGoals(): Promise<SavingsGoal[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Non authentifié');
  const { data, error } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_archived', false)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export function useSavingsGoals() {
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: queryKeys.savingsGoals,
    queryFn: fetchGoals,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.savingsGoals });

  const addGoal = useMutation({
    mutationFn: async (goal: SavingsGoalInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');
      const { error } = await supabase
        .from('savings_goals')
        .insert([{ ...goal, user_id: user.id }]);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const updateGoal = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: SavingsGoalUpdate }) => {
      const { error } = await supabase.from('savings_goals').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const deleteGoal = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('savings_goals').delete().eq('id', id);
      if (error) throw error;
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
    error: error ? (error as Error).message : null,
    refresh: refetch,
    addGoal: (goal: SavingsGoalInput) => addGoal.mutateAsync(goal),
    updateGoal: (id: string, updates: SavingsGoalUpdate) =>
      updateGoal.mutateAsync({ id, updates }),
    deleteGoal: (id: string) => deleteGoal.mutateAsync(id),
    addContribution,
  };
}
