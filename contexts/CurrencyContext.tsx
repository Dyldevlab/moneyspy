import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

export interface Currency {
  code: string;
  symbol: string;
  name: string;
  rate: number; // Taux par rapport à EUR (base)
}

export const CURRENCIES: Currency[] = [
  { code: 'EUR', symbol: '€', name: 'Euro', rate: 1 },
  { code: 'USD', symbol: '$', name: 'Dollar US', rate: 1.09 },
  { code: 'GBP', symbol: '£', name: 'Livre Sterling', rate: 0.86 },
  { code: 'CHF', symbol: 'CHF', name: 'Franc Suisse', rate: 0.94 },
  { code: 'CAD', symbol: 'C$', name: 'Dollar Canadien', rate: 1.47 },
  { code: 'JPY', symbol: '¥', name: 'Yen Japonais', rate: 161.5 },
  { code: 'CNY', symbol: '¥', name: 'Yuan Chinois', rate: 7.85 },
  { code: 'MAD', symbol: 'DH', name: 'Dirham Marocain', rate: 10.8 },
];

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  formatAmount: (amount: number) => string;
  convertAmount: (amount: number, fromCurrency?: Currency) => number;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

const CURRENCY_STORAGE_KEY = '@moneyspy_currency';

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>(CURRENCIES[0]); // EUR par défaut

  // Charger la devise sauvegardée
  useEffect(() => {
    loadSavedCurrency();
  }, []);

  const loadSavedCurrency = async () => {
    try {
      const saved = await AsyncStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved) {
        const currencyCode = JSON.parse(saved);
        const foundCurrency = CURRENCIES.find(c => c.code === currencyCode);
        if (foundCurrency) {
          setCurrencyState(foundCurrency);
        }
      }
    } catch (error) {
      console.error('Erreur lors du chargement de la devise:', error);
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

  // Formater un montant avec la devise actuelle
  const formatAmount = (amount: number): string => {
    const formatted = Math.abs(amount).toLocaleString('fr-FR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    return `${amount < 0 ? '-' : ''}${formatted} ${currency.symbol}`;
  };

  // Convertir un montant d'une devise à la devise actuelle
  const convertAmount = (amount: number, fromCurrency: Currency = CURRENCIES[0]): number => {
    // Convertir d'abord en EUR (base), puis vers la devise cible
    const amountInEUR = amount / fromCurrency.rate;
    return amountInEUR * currency.rate;
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatAmount, convertAmount }}>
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
