import * as Sentry from '@sentry/react-native';

const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

let initialized = false;

export function initSentry() {
  if (initialized) return;
  if (!SENTRY_DSN) {
    if (__DEV__) console.log('[Sentry] DSN non configuré, monitoring désactivé');
    return;
  }

  Sentry.init({
    dsn: SENTRY_DSN,
    enableAutoSessionTracking: true,
    sendDefaultPii: false,
    tracesSampleRate: __DEV__ ? 1.0 : 0.2,
    debug: __DEV__,
  });

  initialized = true;
}

export function captureError(error: unknown, context?: string) {
  if (!initialized) return;
  Sentry.withScope((scope) => {
    if (context) scope.setTag('context', context);
    if (error instanceof Error) {
      Sentry.captureException(error);
    } else {
      Sentry.captureMessage(typeof error === 'string' ? error : 'Unknown error', 'error');
    }
  });
}
