import { useTheme } from '../lib/theme';
import { themes } from '@dompet/shared';
import type { ThemeName } from '@dompet/shared';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const [cycleDay, setCycleDay] = useState(1);
  const [currency, setCurrency] = useState('IDR');
  const [locale, setLocale] = useState('id-ID');
  const [apiUrl, setApiUrl] = useState(localStorage.getItem('dompet-api-url') || '');
  const [authToken, setAuthToken] = useState(localStorage.getItem('dompet-auth-token') || '');
  const [widgets, setWidgets] = useState<string[]>(['summary', 'accounts', 'expenses', 'cashflow', 'networth', 'recent']);
  const [llmUrl, setLlmUrl] = useState('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions');
  const [llmApiKey, setLlmApiKey] = useState('');
  const [llmModel, setLlmModel] = useState('gemini-2.5-flash');
  const [llmHasKey, setLlmHasKey] = useState(false);
  const allWidgets = [
    { id: 'summary', label: 'Income/Expenses/Net' },
    { id: 'accounts', label: 'Account Balances' },
    { id: 'expenses', label: 'Expense Structure + Cash Flow' },
    { id: 'networth', label: 'Net Worth Chart' },
    { id: 'recent', label: 'Recent Transactions' },
  ];

  useEffect(() => {
    api.getCycleStartDay().then((r) => setCycleDay(r.cycleStartDay)).catch(() => {});
    api.getCurrency().then((r) => { setCurrency(r.currency); setLocale(r.locale); }).catch(() => {});
    api.getDashboardWidgets().then((r) => setWidgets(r.widgets)).catch(() => {});
    api.getLlmConfig().then((r) => { setLlmUrl(r.url); setLlmModel(r.model); setLlmHasKey(r.hasKey); }).catch(() => {});
  }, []);

  const saveCycleDay = async (day: number) => {
    setCycleDay(day);
    await api.setCycleStartDay(day);
  };

  const saveCurrency = async (c: string, l: string) => {
    setCurrency(c); setLocale(l);
    await api.setCurrency({ currency: c, locale: l });
  };

  const toggleWidget = async (id: string) => {
    const next = widgets.includes(id) ? widgets.filter(w => w !== id) : [...widgets, id];
    setWidgets(next);
    await api.setDashboardWidgets(next);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Settings</h2>

      <div className="space-y-3">
        <h3 className="font-semibold" style={{ color: theme.textMuted }}>Connection</h3>
        <div className="rounded-xl p-4 space-y-3" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <div>
            <label className="text-xs block mb-1" style={{ color: theme.textFaint }}>API URL (leave empty for same-origin)</label>
            <input type="text" value={apiUrl} onChange={e => setApiUrl(e.target.value)} placeholder="http://localhost:3000"
              style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14, width: '100%' }} />
          </div>
          <div>
            <label className="text-xs block mb-1" style={{ color: theme.textFaint }}>Auth Token (leave empty if auth is disabled)</label>
            <input type="password" value={authToken} onChange={e => setAuthToken(e.target.value)} placeholder="your-secret-token"
              style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14, width: '100%' }} />
          </div>
          <button onClick={() => {
            if (apiUrl) localStorage.setItem('dompet-api-url', apiUrl); else localStorage.removeItem('dompet-api-url');
            if (authToken) localStorage.setItem('dompet-auth-token', authToken); else localStorage.removeItem('dompet-auth-token');
            location.reload();
          }} className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: theme.primary, color: theme.bg }}>
            Save & Reconnect
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-semibold" style={{ color: theme.textMuted }}>Theme</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {(Object.keys(themes) as ThemeName[]).map((name) => {
            const t = themes[name];
            const active = theme.name === name;
            return (
              <button
                key={name}
                onClick={() => setTheme(name)}
                className="rounded-xl p-4 text-left transition-all"
                style={{
                  background: t.surface,
                  border: `2px solid ${active ? t.primary : t.border}`,
                  boxShadow: active ? `0 0 0 2px ${t.primary}40` : 'none',
                }}
              >
                <p className="font-semibold capitalize mb-3" style={{ color: t.text }}>{name}</p>
                <div className="flex gap-1.5 mb-2">
                  {t.accent.slice(0, 6).map((c, i) => (
                    <div key={i} className="w-5 h-5 rounded-full" style={{ background: c }} />
                  ))}
                </div>
                <div className="flex gap-2 text-xs mt-2">
                  <span className="px-2 py-0.5 rounded" style={{ background: t.positive, color: t.bg }}>+Income</span>
                  <span className="px-2 py-0.5 rounded" style={{ background: t.negative, color: t.bg }}>-Expense</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-semibold" style={{ color: theme.textMuted }}>Budget Cycle Start Day</h3>
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <p className="text-sm mb-3" style={{ color: theme.textFaint }}>
            Day of the month when your budget and dashboard cycle begins (e.g. your payday).
          </p>
          <select
            value={String(cycleDay)}
            onChange={(e) => saveCycleDay(parseInt(e.target.value))}
            style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14 }}
          >
            {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={String(d)}>{d}{d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th'} of each month</option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-semibold" style={{ color: theme.textMuted }}>Currency Format</h3>
        <div className="rounded-xl p-4 flex gap-3" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <select value={`${currency}|${locale}`} onChange={(e) => { const [c, l] = e.target.value.split('|'); saveCurrency(c, l); }}
            style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14 }}>
            <option value="IDR|id-ID">IDR — Rp (Indonesian Rupiah)</option>
            <option value="USD|en-US">USD — $ (US Dollar)</option>
            <option value="EUR|de-DE">EUR — € (Euro)</option>
            <option value="GBP|en-GB">GBP — £ (British Pound)</option>
            <option value="JPY|ja-JP">JPY — ¥ (Japanese Yen)</option>
            <option value="SGD|en-SG">SGD — S$ (Singapore Dollar)</option>
            <option value="MYR|ms-MY">MYR — RM (Malaysian Ringgit)</option>
          </select>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-semibold" style={{ color: theme.textMuted }}>Dashboard Widgets</h3>
        <div className="rounded-xl p-4 space-y-2" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          {allWidgets.map((w) => (
            <label key={w.id} className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={widgets.includes(w.id)} onChange={() => toggleWidget(w.id)}
                style={{ accentColor: theme.primary }} />
              <span className="text-sm">{w.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-semibold" style={{ color: theme.textMuted }}>OCR / LLM Vision (optional)</h3>
        <div className="rounded-xl p-4 space-y-3" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <p className="text-xs" style={{ color: theme.textFaint }}>Configure a Gemini API key for OCR vision parsing. Get one free at <a href="https://aistudio.google.com/apikey" target="_blank" style={{ color: theme.primary }}>aistudio.google.com</a>. Without this, Tesseract.js is used as fallback.</p>
          <label className="block space-y-1">
            <span className="text-xs" style={{ color: theme.textFaint }}>API URL</span>
            <input value={llmUrl} onChange={e => setLlmUrl(e.target.value)} className="w-full px-3 py-1.5 rounded-lg text-sm" style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}` }} />
          </label>
          <label className="block space-y-1">
            <span className="text-xs" style={{ color: theme.textFaint }}>API Key {llmHasKey && '(saved ✓)'}</span>
            <input type="password" value={llmApiKey} onChange={e => setLlmApiKey(e.target.value)} placeholder={llmHasKey ? '••••••••' : ''} className="w-full px-3 py-1.5 rounded-lg text-sm" style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}` }} />
          </label>
          <label className="block space-y-1">
            <span className="text-xs" style={{ color: theme.textFaint }}>Model</span>
            <input value={llmModel} onChange={e => setLlmModel(e.target.value)} className="w-full px-3 py-1.5 rounded-lg text-sm" style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}` }} />
          </label>
          <button onClick={async () => { await api.setLlmConfig({ url: llmUrl, apiKey: llmApiKey || undefined, model: llmModel }); setLlmHasKey(!!llmApiKey || llmHasKey); }} className="px-4 py-1.5 rounded-lg text-sm font-medium" style={{ background: theme.primary, color: theme.bg }}>Save LLM Config</button>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-semibold" style={{ color: theme.textMuted }}>Preview</h3>
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <div className="flex gap-3 mb-3">
            {theme.accent.slice(0, 5).map((c, i) => (
              <div key={i} className="flex-1 rounded-lg p-3 text-center text-xs font-semibold" style={{ background: `${c}20`, color: c, border: `1px solid ${c}40` }}>
                Account {i + 1}
              </div>
            ))}
          </div>
          <div className="flex justify-between py-2" style={{ borderBottom: `1px solid ${theme.border}` }}>
            <span style={{ color: theme.text }}>Sample transaction</span>
            <span style={{ color: theme.negative }}>-Rp50,000</span>
          </div>
          <div className="flex justify-between py-2">
            <span style={{ color: theme.text }}>Income entry</span>
            <span style={{ color: theme.positive }}>+Rp200,000</span>
          </div>
        </div>
      </div>
    </div>
  );
}
