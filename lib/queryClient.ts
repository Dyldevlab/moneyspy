import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Données considérées fraîches pendant 30s : pas de refetch automatique
      staleTime: 30 * 1000,
      // Garde en mémoire 5min après la dernière utilisation
      gcTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

export const queryKeys = {
  categories: ['categories'] as const,
  transactions: (categoryId?: string) =>
    categoryId ? (['transactions', categoryId] as const) : (['transactions'] as const),
  recurringTransactions: ['recurringTransactions'] as const,
  savingsGoals: ['savingsGoals'] as const,
  templates: ['templates'] as const,
};
