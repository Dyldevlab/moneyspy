import { useFixedCharges } from '@/hooks/useFixedCharges';
import { useRecurringTransactions } from '@/hooks/useRecurringTransactions';
import { useStatistics } from '@/hooks/useStatistics';
import { useTransactions } from '@/hooks/useTransactions';
import { useUserSettings } from '@/hooks/useUserSettings';
import { startOfDay } from '@/utils/date';
import { useMemo } from 'react';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type DailyBudget = {
  /** True si le user n'a pas configuré son jour de paie. */
  setupNeeded: boolean;
  /** Solde courant (toutes transactions confondues). */
  balance: number;
  /** Date du prochain jour de paie (ou null si non configuré). */
  nextPayday: Date | null;
  /** Jours restants jusqu'à la prochaine paie (≥ 1). */
  daysUntilPayday: number;
  /** Charges fixes à venir avant la prochaine paie. */
  upcomingFixedCharges: number;
  /** Récurrentes (dépenses) à venir avant la prochaine paie. */
  upcomingRecurringExpenses: number;
  /** Objectif d'épargne mensuel. */
  monthlySavingsTarget: number;
  /** Disponible total entre maintenant et la paie, après charges. */
  availableUntilPayday: number;
  /** Budget alloué par jour pour la période restante. */
  dailyBudget: number;
  /** Dépensé aujourd'hui (somme des dépenses du jour). */
  spentToday: number;
  /** Reste à dépenser aujourd'hui (peut être négatif). */
  remainingToday: number;
};

/**
 * Calcule la date du prochain jour de paie en gérant les bords de mois
 * (si payday=31 et qu'on est en février, on clampe au 28/29).
 */
function getNextPayday(payday: number, today: Date): Date {
  const todayDay = today.getDate();
  const lastDayThisMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const clampedThisMonth = Math.min(payday, lastDayThisMonth);

  if (todayDay < clampedThisMonth) {
    return new Date(today.getFullYear(), today.getMonth(), clampedThisMonth);
  }
  // Paie déjà passée ce mois → mois prochain
  const lastDayNextMonth = new Date(today.getFullYear(), today.getMonth() + 2, 0).getDate();
  const clampedNextMonth = Math.min(payday, lastDayNextMonth);
  return new Date(today.getFullYear(), today.getMonth() + 1, clampedNextMonth);
}

/**
 * Renvoie la date à laquelle une charge fixe (jour=N) tombera prochainement
 * (ce mois si pas encore passée, sinon mois suivant), avec clamp jour > derniers jours.
 */
function getNextChargeDate(dayOfMonth: number, today: Date): Date {
  const todayDay = today.getDate();
  const lastDayThisMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const clampedThisMonth = Math.min(dayOfMonth, lastDayThisMonth);

  if (clampedThisMonth >= todayDay) {
    return new Date(today.getFullYear(), today.getMonth(), clampedThisMonth);
  }
  const lastDayNextMonth = new Date(today.getFullYear(), today.getMonth() + 2, 0).getDate();
  const clampedNextMonth = Math.min(dayOfMonth, lastDayNextMonth);
  return new Date(today.getFullYear(), today.getMonth() + 1, clampedNextMonth);
}

export function useDailyBudget(): DailyBudget & { loading: boolean } {
  const { settings, loading: settingsLoading } = useUserSettings();
  const { fixedCharges, loading: chargesLoading } = useFixedCharges();
  const { recurringTransactions, loading: recurLoading } = useRecurringTransactions();
  const { transactions, loading: txLoading } = useTransactions();
  const { balance, loading: statsLoading } = useStatistics();

  const loading = settingsLoading || chargesLoading || recurLoading || txLoading || statsLoading;

  const result = useMemo<DailyBudget>(() => {
    const payday = settings?.payday ?? null;
    const monthlySavingsTarget = settings?.monthly_savings_target ?? 0;

    if (!payday) {
      return {
        setupNeeded: true,
        balance,
        nextPayday: null,
        daysUntilPayday: 0,
        upcomingFixedCharges: 0,
        upcomingRecurringExpenses: 0,
        monthlySavingsTarget,
        availableUntilPayday: balance,
        dailyBudget: 0,
        spentToday: 0,
        remainingToday: 0,
      };
    }

    const now = new Date();
    const todayStartTs = startOfDay(now);
    const todayEndTs = todayStartTs + MS_PER_DAY;

    const nextPayday = getNextPayday(payday, now);
    const daysUntilPayday = Math.max(
      1,
      Math.ceil((nextPayday.getTime() - todayStartTs) / MS_PER_DAY)
    );

    // Charges fixes à venir : prochaines occurrences entre demain et la paie incluse
    const upcomingFixedCharges = fixedCharges
      .filter((c) => c.is_active)
      .reduce((sum, c) => {
        const chargeDate = getNextChargeDate(c.day_of_month, now);
        // On compte la charge si elle tombe avant ou le jour de la paie.
        // Si elle tombe aujourd'hui, on la considère encore à venir (elle n'est pas
        // forcément déjà débitée et l'utilisateur doit pouvoir l'anticiper).
        if (chargeDate.getTime() <= nextPayday.getTime()) {
          return sum + Number(c.amount);
        }
        return sum;
      }, 0);

    // Récurrentes-dépenses à venir : next_date entre maintenant et la paie
    const upcomingRecurringExpenses = recurringTransactions
      .filter((r) => r.is_active && r.amount < 0)
      .reduce((sum, r) => {
        const next = new Date(r.next_date).getTime();
        if (next > todayStartTs && next <= nextPayday.getTime()) {
          return sum + Math.abs(Number(r.amount));
        }
        return sum;
      }, 0);

    const availableUntilPayday =
      balance - upcomingFixedCharges - upcomingRecurringExpenses - monthlySavingsTarget;

    const dailyBudget = availableUntilPayday / daysUntilPayday;

    const spentToday = transactions
      .filter((t) => {
        const ts = new Date(t.transaction_date).getTime();
        return ts >= todayStartTs && ts < todayEndTs && t.amount < 0;
      })
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);

    const remainingToday = dailyBudget - spentToday;

    return {
      setupNeeded: false,
      balance,
      nextPayday,
      daysUntilPayday,
      upcomingFixedCharges,
      upcomingRecurringExpenses,
      monthlySavingsTarget,
      availableUntilPayday,
      dailyBudget,
      spentToday,
      remainingToday,
    };
  }, [settings, fixedCharges, recurringTransactions, transactions, balance]);

  return { ...result, loading };
}
