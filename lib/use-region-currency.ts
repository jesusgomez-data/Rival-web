'use client';

import { useState } from 'react';

/**
 * Client-side hook: auto-detects currency from the browser timezone,
 * and lets the user toggle it manually (for pricing pages).
 */
export function useRegionCurrency(defaultCurrency?: string) {
    const detected = (() => {
        if (defaultCurrency) return defaultCurrency;
        try {
            const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
            return tz.startsWith('Europe/') ? 'EUR' : 'USD';
        } catch {
            return 'USD';
        }
    })();
    const [currency, setCurrency] = useState<string>(detected);
    const isEurope = currency === 'EUR';
    const symbol = isEurope ? '€' : '$';
    return { currency, symbol, isEurope, setCurrency };
}
