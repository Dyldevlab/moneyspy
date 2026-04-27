import { useAuth } from '@/contexts/AuthContext';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/queryClient';
import { FixedCharge, FixedChargeInput, FixedChargeUpdate, supabase } from '@/lib/supabase';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

async function fetchFixedCharges(userId: string): Promise<FixedCharge[]> {
  const { data, error } = await supabase
    .from('fixed_charges')
    .select('*')
    .eq('user_id', userId)
    .order('day_of_month', { ascending: true });
  if (error) throw error;
  return data || [];
}

export function useFixedCharges() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [...queryKeys.fixedCharges, userId ?? 'anon'] as const,
    queryFn: () => fetchFixedCharges(userId!),
    enabled: !!userId,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.fixedCharges });
    queryClient.invalidateQueries({ queryKey: queryKeys.dailyBudget });
  };

  const addCharge = useMutation({
    mutationFn: async (charge: FixedChargeInput) => {
      if (!userId) throw new Error('Non authentifié');
      const { data, error } = await supabase
        .from('fixed_charges')
        .insert([{ ...charge, user_id: userId }])
        .select()
        .single();
      if (error) throw error;
      return data as FixedCharge;
    },
    onSuccess: invalidate,
  });

  const updateCharge = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: FixedChargeUpdate }) => {
      const { data, error } = await supabase
        .from('fixed_charges')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as FixedCharge;
    },
    onSuccess: invalidate,
  });

  const deleteCharge = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('fixed_charges').delete().eq('id', id);
      if (error) throw error;
      return id;
    },
    onSuccess: invalidate,
  });

  return {
    fixedCharges: data ?? [],
    loading: isLoading,
    error: error ? getErrorMessage(error) : null,
    refresh: refetch,
    addCharge: (charge: FixedChargeInput) => addCharge.mutateAsync(charge),
    updateCharge: (id: string, updates: FixedChargeUpdate) =>
      updateCharge.mutateAsync({ id, updates }),
    deleteCharge: (id: string) => deleteCharge.mutateAsync(id),
  };
}
