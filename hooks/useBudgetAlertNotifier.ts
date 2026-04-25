import { notifyBudgetAlert } from '@/lib/notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef } from 'react';

import type { BudgetAlert } from '@/lib/supabase';

const NOTIFIED_KEY = '@moneyspy_notified_budget_alerts';

type NotifiedRecord = {
  /** YYYY-MM du mois en cours */
  month: string;
  /** Set des "categoryId:severity" déjà notifiés ce mois */
  keys: string[];
};

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

async function loadNotified(): Promise<Set<string>> {
  try {
    const raw = await AsyncStorage.getItem(NOTIFIED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as NotifiedRecord;
    if (parsed.month !== currentMonth()) return new Set(); // reset chaque mois
    return new Set(parsed.keys);
  } catch {
    return new Set();
  }
}

async function saveNotified(keys: Set<string>): Promise<void> {
  const record: NotifiedRecord = {
    month: currentMonth(),
    keys: Array.from(keys),
  };
  await AsyncStorage.setItem(NOTIFIED_KEY, JSON.stringify(record));
}

/**
 * Envoie une notif locale dès qu'une nouvelle alerte budget apparaît
 * (catégorie qui passe à >= 80% ou >= 100%). Ne notifie qu'une fois par
 * (catégorie, sévérité) par mois pour éviter le spam.
 */
export function useBudgetAlertNotifier(alerts: BudgetAlert[]) {
  const initialized = useRef(false);
  const notifiedRef = useRef<Set<string>>(new Set());

  // Initialisation : charger le cache, ne PAS notifier les alertes existantes
  useEffect(() => {
    (async () => {
      const cache = await loadNotified();
      // Au premier mount, on marque toutes les alertes courantes comme déjà notifiées
      // pour ne pas re-spam à chaque ouverture d'app.
      for (const alert of alerts) {
        cache.add(`${alert.categoryId}:${alert.severity}`);
      }
      notifiedRef.current = cache;
      await saveNotified(cache);
      initialized.current = true;
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Watcher : à chaque changement de `alerts`, détecter les nouveautés
  useEffect(() => {
    if (!initialized.current) return;

    (async () => {
      let changed = false;
      for (const alert of alerts) {
        const key = `${alert.categoryId}:${alert.severity}`;
        if (!notifiedRef.current.has(key)) {
          await notifyBudgetAlert(alert.categoryName, alert.categoryIcon, alert.percentage);
          notifiedRef.current.add(key);
          changed = true;
        }
      }
      if (changed) {
        await saveNotified(notifiedRef.current);
      }
    })();
  }, [alerts]);
}
