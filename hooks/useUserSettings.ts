import { useAuth } from '@/contexts/AuthContext';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/queryClient';
import { supabase, UserSettings, UserSettingsUpdate } from '@/lib/supabase';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

async function fetchUserSettings(userId: string): Promise<UserSettings | null> {
  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return (data as UserSettings) ?? null;
}

export function useUserSettings() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [...queryKeys.userSettings, userId ?? 'anon'] as const,
    queryFn: () => fetchUserSettings(userId!),
    enabled: !!userId,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.userSettings });
    queryClient.invalidateQueries({ queryKey: queryKeys.dailyBudget });
  };

  const updateSettings = useMutation({
    mutationFn: async (updates: UserSettingsUpdate) => {
      if (!userId) throw new Error('Non authentifié');
      // Upsert : crée la ligne si elle n'existe pas
      const { data, error } = await supabase
        .from('user_settings')
        .upsert(
          { user_id: userId, ...updates },
          { onConflict: 'user_id' }
        )
        .select()
        .single();
      if (error) throw error;
      return data as UserSettings;
    },
    onSuccess: invalidate,
  });

  return {
    settings: data ?? null,
    loading: isLoading,
    error: error ? getErrorMessage(error) : null,
    refresh: refetch,
    updateSettings: (updates: UserSettingsUpdate) => updateSettings.mutateAsync(updates),
  };
}
