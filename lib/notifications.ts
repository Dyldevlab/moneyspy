import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const NOTIFS_ENABLED_KEY = '@moneyspy_notifs_enabled';
const RECAP_HOUR_KEY = '@moneyspy_recap_hour';
const RECAP_DAY_KEY = '@moneyspy_recap_day';
const DAILY_BRIEF_ENABLED_KEY = '@moneyspy_daily_brief_enabled';
const DAILY_BRIEF_HOUR_KEY = '@moneyspy_daily_brief_hour';
const DAILY_BRIEF_MINUTE_KEY = '@moneyspy_daily_brief_minute';
const WEEKLY_RECAP_ID = 'weekly-recap';
const DAILY_BRIEF_ID = 'daily-brief';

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
  /** Heure 0-23 du récap hebdo */
  recapHour: number;
  /** Brief quotidien activé */
  dailyBriefEnabled: boolean;
  /** Heure 0-23 du brief quotidien */
  dailyBriefHour: number;
  /** Minute 0-59 du brief quotidien */
  dailyBriefMinute: number;
};

export async function getNotifsPreferences(): Promise<NotifsPreferences> {
  const [enabledRaw, hourRaw, dayRaw, briefEnabledRaw, briefHourRaw, briefMinuteRaw] =
    await Promise.all([
      AsyncStorage.getItem(NOTIFS_ENABLED_KEY),
      AsyncStorage.getItem(RECAP_HOUR_KEY),
      AsyncStorage.getItem(RECAP_DAY_KEY),
      AsyncStorage.getItem(DAILY_BRIEF_ENABLED_KEY),
      AsyncStorage.getItem(DAILY_BRIEF_HOUR_KEY),
      AsyncStorage.getItem(DAILY_BRIEF_MINUTE_KEY),
    ]);
  return {
    enabled: enabledRaw === null ? true : enabledRaw === 'true',
    recapHour: hourRaw === null ? 9 : parseInt(hourRaw, 10),
    recapDay: dayRaw === null ? 1 : parseInt(dayRaw, 10),
    dailyBriefEnabled: briefEnabledRaw === null ? true : briefEnabledRaw === 'true',
    dailyBriefHour: briefHourRaw === null ? 8 : parseInt(briefHourRaw, 10),
    dailyBriefMinute: briefMinuteRaw === null ? 30 : parseInt(briefMinuteRaw, 10),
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
  if (prefs.dailyBriefEnabled !== undefined) {
    await AsyncStorage.setItem(DAILY_BRIEF_ENABLED_KEY, String(prefs.dailyBriefEnabled));
  }
  if (prefs.dailyBriefHour !== undefined) {
    await AsyncStorage.setItem(DAILY_BRIEF_HOUR_KEY, String(prefs.dailyBriefHour));
  }
  if (prefs.dailyBriefMinute !== undefined) {
    await AsyncStorage.setItem(DAILY_BRIEF_MINUTE_KEY, String(prefs.dailyBriefMinute));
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
 * Programme la notif quotidienne du matin avec le brief budget. Annule la précédente.
 * Si la pref daily brief est désactivée ou que les notifs sont off, ne fait rien
 * (et annule toute notif daily-brief existante).
 *
 * @param remainingToday  Reste à dépenser aujourd'hui (€). Si null, la notif est plus générique.
 * @param daysUntilPayday Nombre de jours avant la prochaine paie (≥ 1).
 * @param spentYesterday  Total dépensé hier (€). Si > 0, ajouté au corps de la notif.
 */
export async function scheduleDailyBrief({
  remainingToday,
  daysUntilPayday,
  spentYesterday,
}: {
  remainingToday: number | null;
  daysUntilPayday: number | null;
  spentYesterday: number;
}): Promise<void> {
  // Toujours annuler l'ancienne — qu'on la replanifie ou pas
  await Notifications.cancelScheduledNotificationAsync(DAILY_BRIEF_ID).catch(() => {});

  const prefs = await getNotifsPreferences();
  if (!prefs.enabled || !prefs.dailyBriefEnabled) return;

  let title = 'Bonjour 👋';
  let body = 'Ouvre l’app pour voir ton budget du jour.';

  if (remainingToday !== null && daysUntilPayday !== null) {
    const remaining = Math.round(remainingToday);
    if (remaining < 0) {
      title = `Budget dépassé de ${Math.abs(remaining)}€ 🚨`;
    } else if (remaining === 0) {
      title = `Aujourd’hui : 0€ dispo`;
    } else {
      title = `Aujourd’hui : ${remaining}€ dispos 💸`;
    }

    const dayLabel = daysUntilPayday > 1 ? `${daysUntilPayday} jours` : `${daysUntilPayday} jour`;
    body = `Paie dans ${dayLabel}.`;
    if (spentYesterday > 0) {
      body += ` Hier tu as dépensé ${Math.round(spentYesterday)}€.`;
    }
  }

  await Notifications.scheduleNotificationAsync({
    identifier: DAILY_BRIEF_ID,
    content: { title, body, sound: true },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: prefs.dailyBriefHour,
      minute: prefs.dailyBriefMinute,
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
