import { useAuth } from '@/contexts/AuthContext';
import { useCategories } from '@/hooks/useCategories';
import { useStatistics } from '@/hooks/useStatistics';
import {
  getNotifsPreferences,
  requestPermissions,
  scheduleWeeklyRecap,
} from '@/lib/notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef } from 'react';

const PERMISSIONS_PROMPTED_KEY = '@moneyspy_notifs_permission_prompted';

function extractFirstName(email: string | undefined): string | null {
  if (!email) return null;
  const local = email.split('@')[0];
  // "brandon.nalin" → "Brandon"
  const first = local.split(/[._-]/)[0];
  if (!first) return null;
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

/**
 * À appeler depuis l'écran d'accueil. Une fois par session :
 * - Demande la permission de notif (la première fois seulement)
 * - Programme le récap hebdo si activé dans les préférences
 */
export function useNotificationsBootstrap() {
  const { session } = useAuth();
  const { categories } = useCategories();
  const stats = useStatistics();
  const ranThisSession = useRef(false);

  useEffect(() => {
    if (ranThisSession.current) return;
    if (!session?.user) return;
    if (categories.length === 0 || stats.loading) return;

    ranThisSession.current = true;

    (async () => {
      try {
        // Première fois → demande la permission
        const alreadyPrompted = await AsyncStorage.getItem(PERMISSIONS_PROMPTED_KEY);
        if (!alreadyPrompted) {
          await requestPermissions();
          await AsyncStorage.setItem(PERMISSIONS_PROMPTED_KEY, 'true');
        }

        const prefs = await getNotifsPreferences();
        if (!prefs.enabled) return;

        // Calcule budget total restant
        const totalBudget = categories
          .filter((c) => c.type === 'expense')
          .reduce((sum, c) => sum + (c.budget || 0), 0);
        const remaining = totalBudget - stats.expenses;

        const firstName = extractFirstName(session.user.email);
        await scheduleWeeklyRecap(firstName, remaining);
      } catch (err) {
        // Silent fail : pas de notif n'est pas bloquant
        console.warn('[notifications-bootstrap]', err);
      }
    })();
  }, [session, categories, stats.loading, stats.expenses]);
}
