// lib/errors.ts

import { PostgrestError } from '@supabase/supabase-js';
import { captureError } from './sentry';

/**
 * Types d'erreurs spécifiques à l'application
 */
export enum ErrorType {
  AUTHENTICATION = 'authentication',
  NETWORK = 'network',
  VALIDATION = 'validation',
  DATABASE = 'database',
  UNKNOWN = 'unknown',
}

/**
 * Classe d'erreur personnalisée pour l'application
 */
export class AppError extends Error {
  type: ErrorType;
  code?: string;
  details?: unknown;

  constructor(message: string, type: ErrorType = ErrorType.UNKNOWN, code?: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.type = type;
    this.code = code;
    this.details = details;
  }
}

/**
 * Convertit une erreur Supabase en AppError avec un message utilisateur
 */
export function handleSupabaseError(error: unknown): AppError {
  // Erreur Supabase (PostgrestError)
  if (isPostgrestError(error)) {
    const postgrestError = error as PostgrestError;

    // Erreur d'authentification
    if (postgrestError.code === 'PGRST301' || postgrestError.message.includes('JWT')) {
      return new AppError(
        'Session expirée. Veuillez vous reconnecter.',
        ErrorType.AUTHENTICATION,
        postgrestError.code,
        postgrestError
      );
    }

    // Erreur de contrainte unique (duplicate)
    if (postgrestError.code === '23505') {
      return new AppError(
        'Cet élément existe déjà.',
        ErrorType.VALIDATION,
        postgrestError.code,
        postgrestError
      );
    }

    // Erreur de clé étrangère
    if (postgrestError.code === '23503') {
      return new AppError(
        'Cette action ne peut pas être effectuée car des éléments dépendent de celui-ci.',
        ErrorType.DATABASE,
        postgrestError.code,
        postgrestError
      );
    }

    // Autres erreurs de base de données
    return new AppError(
      'Une erreur est survenue lors de l\'opération. Veuillez réessayer.',
      ErrorType.DATABASE,
      postgrestError.code,
      postgrestError
    );
  }

  // Erreur réseau
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return new AppError(
      'Erreur de connexion. Vérifiez votre connexion internet.',
      ErrorType.NETWORK,
      undefined,
      error
    );
  }

  // Erreur standard
  if (error instanceof Error) {
    // Erreur d'authentification personnalisée
    if (error.message.includes('authentifié')) {
      return new AppError(error.message, ErrorType.AUTHENTICATION, undefined, error);
    }

    return new AppError(error.message, ErrorType.UNKNOWN, undefined, error);
  }

  // Erreur inconnue
  return new AppError(
    'Une erreur inattendue est survenue.',
    ErrorType.UNKNOWN,
    undefined,
    error
  );
}

/**
 * Type guard pour vérifier si une erreur est une PostgrestError
 */
function isPostgrestError(error: unknown): error is PostgrestError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error &&
    'details' in error
  );
}

/**
 * Log une erreur. En dev : console détaillé. En prod : envoie à Sentry.
 */
export function logError(error: AppError | Error, context?: string): void {
  if (__DEV__) {
    console.group(`🔴 Error${context ? ` [${context}]` : ''}`);
    console.error('Message:', error.message);

    if (error instanceof AppError) {
      console.error('Type:', error.type);
      if (error.code) console.error('Code:', error.code);
      if (error.details) console.error('Details:', error.details);
    }

    console.error('Stack:', error.stack);
    console.groupEnd();
  }

  // Envoie à Sentry (no-op si DSN non configuré)
  captureError(error, context);
}

/**
 * Lance une AppError de type VALIDATION si la condition est falsy.
 */
export function assertValid(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new AppError(message, ErrorType.VALIDATION);
  }
}

/**
 * Garde-fou pour montants : positifs, finis, < 1 milliard.
 */
export function validateAmount(amount: number): number {
  assertValid(Number.isFinite(amount), 'Le montant est invalide.');
  assertValid(amount > 0, 'Le montant doit être supérieur à 0.');
  assertValid(amount < 1_000_000_000, 'Le montant est trop élevé.');
  return amount;
}

/**
 * Extrait un message lisible d'une valeur inconnue (catch).
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'Une erreur inattendue est survenue.';
}

/**
 * Hook helper pour gérer les erreurs de manière cohérente
 */
export function createErrorHandler(setError: (error: string | null) => void, context?: string) {
  return (error: unknown): AppError => {
    const appError = handleSupabaseError(error);
    setError(appError.message);
    logError(appError, context);
    return appError;
  };
}
