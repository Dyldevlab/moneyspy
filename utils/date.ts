/**
 * Utilitaires de date partagés. Toutes les fonctions opèrent en heure locale.
 */

/** Renvoie le timestamp (ms) du début du jour local de la date donnée. */
export function startOfDay(d: Date | string | number): number {
  const date = d instanceof Date ? d : new Date(d);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Renvoie une nouvelle Date au début du jour local. */
export function startOfDayDate(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Renvoie une nouvelle Date à la fin du jour local (23:59:59.999). */
export function endOfDayDate(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

/** Premier jour du mois local. */
export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

/**
 * Ajoute n mois à la date en préservant le jour quand c'est possible.
 * Si le mois cible n'a pas ce jour (ex : 31 janvier + 1 mois → 28/29 février),
 * on clampe au dernier jour du mois cible. Évite le rollover JS qui ferait
 * tomber un 31 janvier sur le 3 mars.
 */
export function addMonths(d: Date, n: number): Date {
  const targetYear = d.getFullYear();
  const targetMonth = d.getMonth() + n;
  // new Date(year, month+n, 0) renvoie le dernier jour du mois cible
  const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const day = Math.min(d.getDate(), lastDayOfTargetMonth);
  return new Date(
    targetYear,
    targetMonth,
    day,
    d.getHours(),
    d.getMinutes(),
    d.getSeconds(),
    d.getMilliseconds()
  );
}

/** Ajoute n jours à la date. */
export function addDays(d: Date, n: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + n);
  return next;
}

/** Ajoute n années à la date. Préserve le 29/02 → 28/02 si l'année cible n'est pas bissextile. */
export function addYears(d: Date, n: number): Date {
  return addMonths(d, n * 12);
}

/** Vrai si les deux dates sont dans le même jour local. */
export function isSameDay(a: Date, b: Date): boolean {
  return startOfDay(a) === startOfDay(b);
}

/** Format dd/mm court FR pour la grille calendrier. */
export function formatDayLabel(d: Date): string {
  return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}
