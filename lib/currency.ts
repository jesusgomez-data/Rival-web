'use client';
import { useState } from 'react';

// ISO 3166-1 alpha-2 codes of European countries → EUR
const EUROPEAN_COUNTRIES = new Set([
    'AL','AD','AT','BY','BE','BA','BG','HR','CY','CZ','DK','EE','FI','FR',
    'DE','GR','HU','IS','IE','IT','XK','LV','LI','LT','LU','MK','MT','MD',
    'MC','ME','NL','NO','PL','PT','RO','SM','RS','SK','SI','ES','SE','CH',
    'UA','GB','VA',
]);

// Country names (Spanish/English) → EUR
const EUROPEAN_COUNTRY_NAMES = new Set([
    'spain','españa','france','francia','germany','alemania','italy','italia',
    'portugal','netherlands','holanda','países bajos','belgium','bélgica',
    'switzerland','suiza','austria','sweden','suecia','norway','noruega',
    'denmark','dinamarca','finland','finlandia','poland','polonia','greece','grecia',
    'ireland','irlanda','czech republic','república checa','romania','rumanía',
    'hungary','hungría','slovakia','eslovaquia','croatia','croacia',
    'united kingdom','reino unido','uk',
]);

/** Derive currency code ('usd' | 'eur') from a country name or ISO code */
export function currencyFromCountry(country: string | null | undefined): string {
    if (!country) return 'usd';
    const upper = country.trim().toUpperCase();
    if (EUROPEAN_COUNTRIES.has(upper)) return 'eur';
    const lower = country.trim().toLowerCase();
    if (EUROPEAN_COUNTRY_NAMES.has(lower)) return 'eur';
    return 'usd';
}

/** Returns the stored currency of a center org, or derives it from the country field */
export function orgCurrency(org: { currency?: string | null; country?: string | null } | null | undefined): string {
    if (org?.currency) return org.currency;
    return currencyFromCountry(org?.country);
}

/** Human-readable symbol for a currency code */
export function currencySymbol(currency: string): string {
    return currency === 'eur' ? '€' : '$';
}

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
