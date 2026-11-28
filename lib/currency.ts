'use client';

import { useState, useEffect, useCallback } from 'react';

export type CurrencyCode = 'EUR' | 'USD';

const STORAGE_KEY = 'rival_currency';

export function detectRegionCurrency(): CurrencyCode {
  if (typeof window === 'undefined') return 'USD';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'EUR' || saved === 'USD') return saved;
  } catch {}

  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (
      tz.startsWith('Europe/') ||
      tz === 'Atlantic/Canary' ||
      tz === 'Atlantic/Madeira' ||
      tz === 'Atlantic/Azores'
    ) {
      return 'EUR';
    }
  } catch {}

  return 'USD';
}

export function useRegionCurrency() {
  const [currency, setCurrencyState] = useState<CurrencyCode>('USD');

  useEffect(() => {
    setCurrencyState(detectRegionCurrency());
  }, []);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {}
  }, []);

  const symbol = currency === 'EUR' ? '€' : '$';
  const isEurope = currency === 'EUR';

  const formatPrice = useCallback(
    (amount: number) => `${symbol}${amount}`,
    [symbol]
  );

  return { currency, symbol, isEurope, setCurrency, formatPrice };
}
