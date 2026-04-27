import { useDailyBudget } from '@/hooks/useDailyBudget';
import { useTransactions } from '@/hooks/useTransactions';
import { scheduleDailyBrief } from '@/lib/notifications';
import { startOfDay } from '@/utils/date';
import { useEffect } from 'react';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Replanifie la notif quotidienne avec un snapshot du budget courant.
 * À appeler depuis l'écran d'accueil. La notif est annulée si elle est désactivée
 * dans les préférences. Ré-éxécutée chaque fois que les chiffres changent
 * pour que la prochaine notif soit cohérente avec l'état actuel.
 */
export function useDailyBriefScheduler() {
  const budget = useDailyBudget();
  const { transactions } = useTransactions();

  const remainingToday = budget.setupNeeded ? null : budget.remainingToday;
  const daysUntilPayday = budget.setupNeeded ? null : budget.daysUntilPayday;

  // Calcul des dépenses d'hier
  const yesterdayStart = startOfDay(new Date()) - MS_PER_DAY;
  const yesterdayEnd = yesterdayStart + MS_PER_DAY;
  const spentYesterday = transactions
    .filter((t) => {
      const ts = new Date(t.transaction_date).getTime();
      return ts >= yesterdayStart && ts < yesterdayEnd && t.amount < 0;
    })
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  useEffect(() => {
    if (budget.loading) return;
    scheduleDailyBrief({
      remainingToday,
      daysUntilPayday,
      spentYesterday,
    }).catch((err) => {
      console.warn('[daily-brief-scheduler]', err);
    });
  }, [budget.loading, remainingToday, daysUntilPayday, spentYesterday]);
}
