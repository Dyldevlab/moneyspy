# MoneySpy

Application mobile de gestion budgétaire. React Native + Expo + Supabase.

## Features

- Suivi des transactions avec catégorisation par type (revenus / dépenses)
- Budgets mensuels par catégorie avec alertes visuelles à 80% et 100%
- Transactions récurrentes (quotidien / hebdo / mensuel / annuel) avec rattrapage automatique des périodes manquées
- Statistiques : tendance 6 mois, répartition des dépenses, comparaison budget vs réel
- Multi-devises (8 devises) avec taux de change live (API Frankfurter, cache 24h)
- Mode dark / light avec design system unifié
- Export CSV et JSON des données
- Swipe-to-delete sur les transactions
- Toasts custom + retour haptique sur les actions importantes
- Date picker natif iOS / Android

## Stack technique

| Couche | Tech |
|--------|------|
| Framework | Expo SDK 54, Expo Router (file-based) |
| UI | React Native 0.81, React 19, react-native-reanimated 4 |
| State / Cache | TanStack Query v5 |
| Backend | Supabase (Postgres + Auth + RLS) |
| Charts | react-native-gifted-charts |
| Gestures | react-native-gesture-handler |
| Storage local | AsyncStorage |
| Notifs UX | expo-haptics, custom Toast provider |
| Langage | TypeScript strict |

## Architecture

```
app/                    # Écrans (Expo Router)
  (tabs)/               # Tabs : index, categories, graphs
  add-transactions.tsx
  login.tsx
  settings.tsx
  _layout.tsx

components/             # Composants UI réutilisables
  ui/icon-symbol.tsx    # SF Symbols iOS / MaterialIcons Android

contexts/               # Providers globaux
  AuthContext           # Session Supabase
  ThemeContext          # Theme dark/light + design tokens
  CurrencyContext       # Devise sélectionnée + rates live
  ToastContext          # Notifications in-app

hooks/                  # Hooks data branchés sur TanStack Query
  useCategories
  useTransactions
  useStatistics
  useRecurringTransactions

lib/
  supabase.ts           # Client + types DB
  queryClient.ts        # Config TanStack Query
  haptics.ts            # Helper feedback haptique
  errors.ts             # AppError + handlers Supabase

supabase/
  migrations/           # Schéma DB versionné

utils/
  exportTransactions.ts # CSV / JSON via expo-file-system v53
```

## Setup

### Prérequis

- Node 20+
- Expo CLI : `npm install -g expo`
- Un projet Supabase (gratuit) : https://supabase.com

### Installation

```bash
git clone <repo>
cd MoneySpy
npm install
```

### Configuration

Créer un fichier `.env` à la racine :

```env
EXPO_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
```

### Schéma de base de données

Appliquer les migrations dans l'ordre :

```bash
# Via le SQL Editor Supabase, exécuter chaque fichier de supabase/migrations/
```

Ou avec la CLI Supabase :

```bash
supabase link --project-ref <ton-projet>
supabase db push
```

### Lancer l'app

```bash
npx expo start
```

Puis :
- Scanner le QR code avec Expo Go (iOS / Android)
- Ou lancer un emulateur : `npm run android` / `npm run ios`

## Choix techniques notables

### TanStack Query plutôt que Redux / Zustand

La donnée est essentiellement serveur (Supabase). TanStack Query gère :
- Cache automatique avec invalidation ciblée
- Dedup des requêtes parallèles entre écrans
- Refetch en arrière-plan quand stale
- Optimistic updates possibles

Les hooks (`useCategories`, `useTransactions`, etc.) gardent une API simple côté écrans, le cache est transparent.

### Design system dans le ThemeContext

`contexts/ThemeContext.tsx` expose un objet `theme` complet (`colors`, `spacing`, `radius`, `shadows`, `gradient`) dérivé du mode dark/light. Tous les composants l'utilisent via `useTheme()` — zéro valeur hardcoded en dehors de cas vraiment exceptionnels.

### Récurrentes : rattrapage des périodes manquées

Si l'utilisateur n'ouvre pas l'app pendant 3 mois, sa récurrente "loyer mensuel" crée bien les 3 transactions manquées en une seule passe (pas d'oubli). Lock module-scoped pour éviter les doublons en cas d'exécution concurrente. Cf [hooks/useRecurringTransactions.ts](hooks/useRecurringTransactions.ts).

### Taux de change live

Les rates sont fetchés depuis [api.frankfurter.app](https://api.frankfurter.app) (gratuit, sans clé) et mis en cache 24h dans AsyncStorage. Fallback aux rates pré-définis si pas de réseau.

## Limitations connues

- Le traitement des transactions récurrentes se déclenche au focus de l'app (côté client). À migrer vers une Edge Function Supabase + cron pour fonctionner même quand l'app est fermée.
- Pas d'auto-import bancaire (Bridge / Linxo / Powens). Toute saisie est manuelle.
- Pas de notifications push.
- Pas de widget homescreen.
