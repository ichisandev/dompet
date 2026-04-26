import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from './api';

interface CurrencyCtx {
  format: (n: number) => string;
}

const CurrencyContext = createContext<CurrencyCtx>({ format: (n) => `Rp${Math.abs(n).toLocaleString('id-ID')}` });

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

  return <CurrencyContext.Provider value={{ format }}>{children}</CurrencyContext.Provider>;
}

export const useCurrency = () => useContext(CurrencyContext);
