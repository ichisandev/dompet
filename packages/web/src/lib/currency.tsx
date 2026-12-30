import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from './api';

interface CurrencyCtx {
  format: (n: number) => string;
  formatCompact: (n: number) => string;
  currency: string;
  locale: string;
}

const CurrencyContext = createContext<CurrencyCtx>({
  format: (n) => `${n < 0 ? '-' : ''}Rp${Math.abs(n).toLocaleString('id-ID')}`,
  formatCompact: (n) => {
    const abs = Math.abs(n);
    const sign = n < 0 ? '-' : '';
    if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(1)}B`;
    if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(1)}M`;
    if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(0)}K`;
    return `${n}`;
  },
  currency: 'IDR',
  locale: 'id-ID',
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrency] = useState('IDR');
  const [locale, setLocale] = useState('id-ID');

  useEffect(() => {
    api.getCurrency().then((r) => { setCurrency(r.currency); setLocale(r.locale); }).catch(() => {});
  }, []);

  const format = (n: number) => {
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(n);
    } catch {
      return `${n < 0 ? '-' : ''}${currency} ${Math.abs(n).toLocaleString(locale)}`;
    }
  };

  const formatCompact = (n: number) => {
    try {
      return new Intl.NumberFormat(locale, { notation: 'compact', compactDisplay: 'short', maximumFractionDigits: 1 }).format(n);
    } catch {
      const abs = Math.abs(n);
      const sign = n < 0 ? '-' : '';
      if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(1)}B`;
      if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(1)}M`;
      if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(0)}K`;
      return `${n}`;
    }
  };

  return (
    <CurrencyContext.Provider value={{ format, formatCompact, currency, locale }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export const useCurrency = () => useContext(CurrencyContext);
