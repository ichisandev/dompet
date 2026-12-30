import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { themes } from '@dompet/shared';
import type { ThemeName } from '@dompet/shared';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { LedgerStamp, PageHeader } from '../components/ui';

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { format: fmt } = useCurrency();
  const [cycleDay, setCycleDay] = useState(1);
  const [currency, setCurrency] = useState('IDR');
  const [locale, setLocale] = useState('id-ID');
  const [apiUrl, setApiUrl] = useState(localStorage.getItem('dompet-api-url') || '');
  const [authToken, setAuthToken] = useState(localStorage.getItem('dompet-auth-token') || '');
  const [widgets, setWidgets] = useState<string[]>([
    'summary',
    'accounts',
    'expenses',
    'cashflow',
    'networth',
    'recent',
  ]);
  const [llmUrl, setLlmUrl] = useState(
    'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
  );
  const [llmApiKey, setLlmApiKey] = useState('');
  const [llmModel, setLlmModel] = useState('gemini-2.5-flash');
  const [llmHasKey, setLlmHasKey] = useState(false);

  const allWidgets = [
    { id: 'summary', label: 'Income, expenses, and net flow' },
    { id: 'accounts', label: 'Account balances' },
    { id: 'expenses', label: 'Cash flow and spending by category' },
    { id: 'networth', label: 'Net worth chart' },
    { id: 'recent', label: 'Recent transactions' },
  ];

  useEffect(() => {
    api.getCycleStartDay().then((r) => setCycleDay(r.cycleStartDay)).catch(() => {});
    api.getCurrency().then((r) => { setCurrency(r.currency); setLocale(r.locale); }).catch(() => {});
    api.getDashboardWidgets().then((r) => setWidgets(r.widgets)).catch(() => {});
    api
      .getLlmConfig()
      .then((r) => {
        setLlmUrl(r.url);
        setLlmModel(r.model);
        setLlmHasKey(r.hasKey);
      })
      .catch(() => {});
  }, []);

  const saveCycleDay = async (day: number) => {
    setCycleDay(day);
    await api.setCycleStartDay(day);
  };

  const saveCurrency = async (c: string, l: string) => {
    setCurrency(c);
    setLocale(l);
    await api.setCurrency({ currency: c, locale: l });
  };

  const toggleWidget = async (id: string) => {
    const next = widgets.includes(id) ? widgets.filter((w) => w !== id) : [...widgets, id];
    setWidgets(next);
    await api.setDashboardWidgets(next);
  };

  return (
    <div className="space-y-8">
      <PageHeader title="Settings" subtitle="Connection, theme, cycle schedule, and preferences" />

      <section className="space-y-3">
        <h2 className="text-[15px] font-medium" style={{ color: theme.text }}>
          Connection
        </h2>
        <div className="ui-card space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textFaint }}>
              API URL (leave empty for same-origin)
            </span>
            <input
              type="text"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              placeholder="http://localhost:3000"
              className="ui-input num w-full"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textFaint }}>
              Auth token (leave empty if disabled)
            </span>
            <input
              type="password"
              value={authToken}
              onChange={(e) => setAuthToken(e.target.value)}
              placeholder="Bearer token"
              className="ui-input w-full"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              if (apiUrl) localStorage.setItem('dompet-api-url', apiUrl);
              else localStorage.removeItem('dompet-api-url');
              if (authToken) localStorage.setItem('dompet-auth-token', authToken);
              else localStorage.removeItem('dompet-auth-token');
              location.reload();
            }}
            className="ui-btn ui-btn-primary"
          >
            Save and reconnect
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-[15px] font-medium" style={{ color: theme.text }}>
          Theme
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(Object.keys(themes) as ThemeName[]).map((name) => {
            const t = themes[name];
            const active = theme.name === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => setTheme(name)}
                className="rounded-[12px] p-4 text-left cursor-pointer transition-colors"
                style={{
                  background: t.surface,
                  border: `1px solid ${active ? theme.text : t.border}`,
                }}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-sm font-medium" style={{ color: t.text }}>
                    {t.label}
                  </span>
                  {active && (
                    <span className="text-[11px] num" style={{ color: t.primary }}>
                      Active
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 mb-3">
                  {t.accent.slice(0, 6).map((c, i) => (
                    <span
                      key={i}
                      className="w-2.5 h-2.5 rounded-[2px]"
                      style={{ background: c }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-3 text-xs num">
                  <span style={{ color: t.positive }}>+Income</span>
                  <span style={{ color: t.negative }}>-Expense</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="space-y-3">
          <h2 className="text-[15px] font-medium" style={{ color: theme.text }}>
            Budget cycle start day
          </h2>
          <div className="ui-card space-y-3">
            <p className="text-xs" style={{ color: theme.textFaint }}>
              Day of the month when your budget and dashboard cycle begins (for example, your
              payday).
            </p>
            <select
              value={String(cycleDay)}
              onChange={(e) => saveCycleDay(parseInt(e.target.value))}
              className="ui-input num"
            >
              {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={String(d)}>
                  {d}
                  {d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th'} of each month
                </option>
              ))}
            </select>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-[15px] font-medium" style={{ color: theme.text }}>
            Currency format
          </h2>
          <div className="ui-card space-y-3">
            <p className="text-xs" style={{ color: theme.textFaint }}>
              Controls currency symbol and compact chart axis formatting.
            </p>
            <select
              value={`${currency}|${locale}`}
              onChange={(e) => {
                const [c, l] = e.target.value.split('|');
                saveCurrency(c, l);
              }}
              className="ui-input"
            >
              <option value="IDR|id-ID">IDR — Rp (Indonesian Rupiah)</option>
              <option value="USD|en-US">USD — $ (US Dollar)</option>
              <option value="EUR|de-DE">EUR — € (Euro)</option>
              <option value="GBP|en-GB">GBP — £ (British Pound)</option>
              <option value="JPY|ja-JP">JPY — ¥ (Japanese Yen)</option>
              <option value="SGD|en-SG">SGD — S$ (Singapore Dollar)</option>
              <option value="MYR|ms-MY">MYR — RM (Malaysian Ringgit)</option>
            </select>
          </div>
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-[15px] font-medium" style={{ color: theme.text }}>
          Dashboard sections
        </h2>
        <div className="ui-card space-y-2.5">
          {allWidgets.map((w) => (
            <label key={w.id} className="flex items-center gap-3 cursor-pointer h-7">
              <input
                type="checkbox"
                checked={widgets.includes(w.id)}
                onChange={() => toggleWidget(w.id)}
                style={{ accentColor: theme.primary }}
              />
              <span className="text-sm" style={{ color: theme.text }}>
                {w.label}
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-[15px] font-medium" style={{ color: theme.text }}>
          OCR vision (optional)
        </h2>
        <div className="ui-card space-y-4">
          <p className="text-xs" style={{ color: theme.textFaint }}>
            Configure a Gemini API key for OCR vision parsing via{' '}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              style={{ color: theme.primary }}
            >
              aistudio.google.com
            </a>
            . Without a key, Tesseract.js runs locally as fallback.
          </p>
          <label className="block space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textFaint }}>
              API URL
            </span>
            <input
              value={llmUrl}
              onChange={(e) => setLlmUrl(e.target.value)}
              className="ui-input num w-full"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textFaint }}>
              API key {llmHasKey && '(saved)'}
            </span>
            <input
              type="password"
              value={llmApiKey}
              onChange={(e) => setLlmApiKey(e.target.value)}
              placeholder={llmHasKey ? '••••••••' : 'API key'}
              className="ui-input w-full"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textFaint }}>
              Model
            </span>
            <input
              value={llmModel}
              onChange={(e) => setLlmModel(e.target.value)}
              className="ui-input num w-full"
            />
          </label>
          <button
            type="button"
            onClick={async () => {
              await api.setLlmConfig({
                url: llmUrl,
                apiKey: llmApiKey || undefined,
                model: llmModel,
              });
              setLlmHasKey(!!llmApiKey || llmHasKey);
            }}
            className="ui-btn ui-btn-primary"
          >
            Save vision config
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-[15px] font-medium" style={{ color: theme.text }}>
          Preview
        </h2>
        <div className="ui-card space-y-3">
          <div className="flex flex-wrap gap-3 pb-3" style={{ borderBottom: `1px solid ${theme.border}` }}>
            {theme.accent.slice(0, 5).map((c, i) => (
              <div
                key={i}
                className="flex items-center gap-2 px-3 py-2 rounded-[8px] text-xs"
                style={{ background: theme.surfaceHover, border: `1px solid ${theme.border}` }}
              >
                <LedgerStamp color={c} />
                <span style={{ color: theme.textMuted }}>Account {i + 1}</span>
              </div>
            ))}
          </div>
          <div
            className="flex items-center justify-between py-2 text-sm"
            style={{ borderBottom: `1px solid ${theme.border}` }}
          >
            <span style={{ color: theme.text }}>Coffee and snacks</span>
            <span className="num font-medium" style={{ color: theme.negative }}>
              {fmt(-50000)}
            </span>
          </div>
          <div className="flex items-center justify-between py-2 text-sm">
            <span style={{ color: theme.text }}>Salary transfer</span>
            <span className="num font-medium" style={{ color: theme.positive }}>
              +{fmt(200000)}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
