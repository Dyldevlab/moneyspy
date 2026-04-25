import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const NOTIFS_ENABLED_KEY = '@moneyspy_notifs_enabled';
const RECAP_HOUR_KEY = '@moneyspy_recap_hour';
const RECAP_DAY_KEY = '@moneyspy_recap_day';
const WEEKLY_RECAP_ID = 'weekly-recap';

// Setup global pour afficher les notifs même quand l'app est foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestPermissions(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Notifications MoneySpy',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#3b82f6',
    });
  }

  return status === 'granted';
}

export type NotifsPreferences = {
  enabled: boolean;
  /** 1 = lundi, 7 = dimanche (ISO weekday) */
  recapDay: number;
  /** Heure 0-23 */
  recapHour: number;
};

export async function getNotifsPreferences(): Promise<NotifsPreferences> {
  const [enabledRaw, hourRaw, dayRaw] = await Promise.all([
    AsyncStorage.getItem(NOTIFS_ENABLED_KEY),
    AsyncStorage.getItem(RECAP_HOUR_KEY),
    AsyncStorage.getItem(RECAP_DAY_KEY),
  ]);
  return {
    enabled: enabledRaw === null ? true : enabledRaw === 'true',
    recapHour: hourRaw === null ? 9 : parseInt(hourRaw, 10),
    recapDay: dayRaw === null ? 1 : parseInt(dayRaw, 10),
  };
}

export async function setNotifsPreferences(prefs: Partial<NotifsPreferences>): Promise<void> {
  if (prefs.enabled !== undefined) {
    await AsyncStorage.setItem(NOTIFS_ENABLED_KEY, String(prefs.enabled));
  }
  if (prefs.recapHour !== undefined) {
    await AsyncStorage.setItem(RECAP_HOUR_KEY, String(prefs.recapHour));
  }
  if (prefs.recapDay !== undefined) {
    await AsyncStorage.setItem(RECAP_DAY_KEY, String(prefs.recapDay));
  }
}

/**
 * Programme la notif hebdomadaire de récap. Annule la précédente si elle existe.
 * @param firstName Prénom à afficher dans la notif (extrait de l'email user)
 * @param remainingBudget Budget restant à dépenser ce mois (peut être négatif)
 */
export async function scheduleWeeklyRecap(
  firstName: string | null,
  remainingBudget: number
): Promise<void> {
  const prefs = await getNotifsPreferences();
  if (!prefs.enabled) return;

  // Annule l'ancienne notif si elle existe
  await Notifications.cancelScheduledNotificationAsync(WEEKLY_RECAP_ID).catch(() => {});

  const greeting = firstName ? `Bonjour ${firstName} 👋` : 'Bonjour 👋';
  const body =
    remainingBudget >= 0
      ? `Il te reste ${Math.round(remainingBudget)}€ pour finir le mois 💰`
      : `Tu as dépassé ton budget de ${Math.abs(Math.round(remainingBudget))}€ ce mois 🚨`;

  await Notifications.scheduleNotificationAsync({
    identifier: WEEKLY_RECAP_ID,
    content: {
      title: greeting,
      body,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: prefs.recapDay,
      hour: prefs.recapHour,
      minute: 0,
    },
  });
}

/**
 * Notif immédiate quand une catégorie atteint un seuil critique de budget.
 */
export async function notifyBudgetAlert(
  categoryName: string,
  categoryIcon: string,
  percentage: number
): Promise<void> {
  const prefs = await getNotifsPreferences();
  if (!prefs.enabled) return;

  const isOver = percentage >= 100;
  const title = isOver
    ? `${categoryIcon} ${categoryName} : budget dépassé`
    : `${categoryIcon} ${categoryName} : seuil atteint`;
  const body = isOver
    ? `Tu as dépassé ton budget de ${(percentage - 100).toFixed(0)}%`
    : `${percentage.toFixed(0)}% de ton budget utilisé`;

  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
    },
    trigger: null,
  });
}

export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
