import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

export interface Currency {
  code: string;
  symbol: string;
  name: string;
  /** Taux par rapport à EUR (base). 1 EUR = `rate` unités de cette devise */
  rate: number;
}

// Fallback rates utilisés si l'API est indisponible (mis à jour 2024-Q4)
const FALLBACK_RATES: Record<string, number> = {
  EUR: 1,
  USD: 1.09,
  GBP: 0.86,
  CHF: 0.94,
  CAD: 1.47,
  JPY: 161.5,
  CNY: 7.85,
  MAD: 10.8,
};

const CURRENCY_META: Omit<Currency, 'rate'>[] = [
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'USD', symbol: '$', name: 'Dollar US' },
  { code: 'GBP', symbol: '£', name: 'Livre Sterling' },
  { code: 'CHF', symbol: 'CHF', name: 'Franc Suisse' },
  { code: 'CAD', symbol: 'C$', name: 'Dollar Canadien' },
  { code: 'JPY', symbol: '¥', name: 'Yen Japonais' },
  { code: 'CNY', symbol: '¥', name: 'Yuan Chinois' },
  { code: 'MAD', symbol: 'DH', name: 'Dirham Marocain' },
];

function buildCurrencies(rates: Record<string, number>): Currency[] {
  return CURRENCY_META.map(meta => ({
    ...meta,
    rate: rates[meta.code] ?? FALLBACK_RATES[meta.code] ?? 1,
  }));
}

export const CURRENCIES: Currency[] = buildCurrencies(FALLBACK_RATES);

interface CurrencyContextType {
  currency: Currency;
  currencies: Currency[];
  ratesUpdatedAt: number | null;
  setCurrency: (currency: Currency) => void;
  formatAmount: (amount: number) => string;
  convertAmount: (amount: number, fromCurrency?: Currency) => number;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

const CURRENCY_STORAGE_KEY = '@moneyspy_currency';
const RATES_STORAGE_KEY = '@moneyspy_rates';
const RATES_TTL_MS = 24 * 60 * 60 * 1000; // 24h

type CachedRates = {
  rates: Record<string, number>;
  fetchedAt: number;
};

async function loadCachedRates(): Promise<CachedRates | null> {
  try {
    const raw = await AsyncStorage.getItem(RATES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedRates;
    if (!parsed.rates || typeof parsed.fetchedAt !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

async function fetchLiveRates(): Promise<Record<string, number> | null> {
  try {
    const symbols = CURRENCY_META.map(c => c.code)
      .filter(c => c !== 'EUR')
      .join(',');
    // Frankfurter : API publique, gratuite, pas de clé, base EUR par défaut
    const res = await fetch(`https://api.frankfurter.app/latest?from=EUR&to=${symbols}`);
    if (!res.ok) return null;
    const json = (await res.json()) as { rates?: Record<string, number> };
    if (!json.rates) return null;
    return { EUR: 1, ...json.rates };
  } catch {
    return null;
  }
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currencies, setCurrencies] = useState<Currency[]>(CURRENCIES);
  const [currency, setCurrencyState] = useState<Currency>(CURRENCIES[0]);
  const [ratesUpdatedAt, setRatesUpdatedAt] = useState<number | null>(null);

  useEffect(() => {
    void initialize();
  }, []);

  const initialize = async () => {
    // 1. Charger la devise sauvegardée
    try {
      const savedCode = await AsyncStorage.getItem(CURRENCY_STORAGE_KEY);
      if (savedCode) {
        const parsedCode = JSON.parse(savedCode) as string;
        const found = CURRENCIES.find(c => c.code === parsedCode);
        if (found) setCurrencyState(found);
      }
    } catch {
      // ignore
    }

    // 2. Charger les rates en cache
    const cached = await loadCachedRates();
    if (cached) {
      const cachedCurrencies = buildCurrencies(cached.rates);
      setCurrencies(cachedCurrencies);
      setRatesUpdatedAt(cached.fetchedAt);
      setCurrencyState(prev => cachedCurrencies.find(c => c.code === prev.code) ?? prev);
    }

    // 3. Refresh si cache trop vieux ou inexistant
    const isStale = !cached || Date.now() - cached.fetchedAt > RATES_TTL_MS;
    if (isStale) {
      const live = await fetchLiveRates();
      if (live) {
        const fetchedAt = Date.now();
        const liveCurrencies = buildCurrencies(live);
        setCurrencies(liveCurrencies);
        setRatesUpdatedAt(fetchedAt);
        setCurrencyState(prev => liveCurrencies.find(c => c.code === prev.code) ?? prev);
        await AsyncStorage.setItem(
          RATES_STORAGE_KEY,
          JSON.stringify({ rates: live, fetchedAt } satisfies CachedRates)
        );
      }
    }
  };

  const setCurrency = async (newCurrency: Currency) => {
    try {
      setCurrencyState(newCurrency);
      await AsyncStorage.setItem(CURRENCY_STORAGE_KEY, JSON.stringify(newCurrency.code));
    } catch (error) {
      console.error('Erreur lors de la sauvegarde de la devise:', error);
    }
  };

  const formatAmount = (amount: number): string => {
    const formatted = Math.abs(amount).toLocaleString('fr-FR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${amount < 0 ? '-' : ''}${formatted} ${currency.symbol}`;
  };

  const convertAmount = (amount: number, fromCurrency: Currency = CURRENCIES[0]): number => {
    const amountInEUR = amount / fromCurrency.rate;
    return amountInEUR * currency.rate;
  };

  return (
    <CurrencyContext.Provider
      value={{ currency, currencies, ratesUpdatedAt, setCurrency, formatAmount, convertAmount }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within CurrencyProvider');
  }
  return context;
}
