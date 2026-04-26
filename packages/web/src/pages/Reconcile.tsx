import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatRupiah, formatDate } from '../lib/utils';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { CheckCircle, ArrowRight } from 'lucide-react';

type Step = 'input' | 'preview' | 'done';

export default function Reconcile() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [accounts, setAccounts] = useState<any[]>([]);
  const [actuals, setActuals] = useState<Record<string, string>>({});
  const [step, setStep] = useState<Step>('input');
  const [results, setResults] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => { api.getBalances().then(setAccounts); api.getReconciliations().then(setHistory); }, []);

  const diffs = accounts.map((a) => {
    const actual = parseFloat(actuals[a.id] || '') || 0;
    return { ...a, actual, diff: actual - a.balance };
  }).filter((a) => actuals[a.id] !== undefined && actuals[a.id] !== '');

  const handleReconcile = async () => {
    const res = [];
    for (const d of diffs) {
      if (d.diff === 0) continue;
      res.push(await api.reconcile({ accountId: d.id, actualBalance: d.actual }));
    }
    setResults(res); setStep('done'); api.getReconciliations().then(setHistory);
  };

  const inp = { background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14 };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Balance Reconciliation</h2>

      {step === 'input' && (
        <div className="space-y-4">
          <p className="text-sm" style={{ color: theme.textMuted }}>Enter your current real balance for each account. Leave blank to skip.</p>
          {accounts.map((a) => (
            <div key={a.id} className="rounded-xl p-4 flex items-center gap-4" style={{ background: theme.surface, border: `1px solid ${theme.border}`, borderLeft: `4px solid ${theme.accent[a.color % theme.accent.length]}` }}>
              <div className="flex-1">
                <p className="font-medium">{a.name}</p>
                <p className="text-sm" style={{ color: theme.textMuted }}>Calculated: <span style={{ color: a.balance >= 0 ? theme.positive : theme.negative }}>{fmt(a.balance)}</span></p>
              </div>
              <input type="number" step="any" placeholder="Actual balance" value={actuals[a.id] || ''} onChange={(e) => setActuals((p) => ({ ...p, [a.id]: e.target.value }))} className="w-48 text-right" style={inp} />
            </div>
          ))}
          <button onClick={() => setStep('preview')} disabled={diffs.length === 0} className="px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-30" style={{ background: theme.primary, color: theme.bg }}>Preview Adjustments</button>
        </div>
      )}

      {step === 'preview' && (
        <div className="space-y-4">
          <p className="text-sm" style={{ color: theme.textMuted }}>Review the adjustments:</p>
          <div className="rounded-xl overflow-hidden" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
            <table className="w-full text-sm">
              <thead><tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted }}><th className="p-3 text-left">Account</th><th className="p-3 text-right">Calculated</th><th className="p-3 text-right">Actual</th><th className="p-3 text-right">Adjustment</th></tr></thead>
              <tbody>{diffs.map((d) => (
                <tr key={d.id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                  <td className="p-3" style={{ color: theme.accent[d.color % theme.accent.length] }}>{d.name}</td>
                  <td className="p-3 text-right" style={{ color: theme.textMuted }}>{fmt(d.balance)}</td>
                  <td className="p-3 text-right">{fmt(d.actual)}</td>
                  <td className="p-3 text-right font-semibold" style={{ color: d.diff >= 0 ? theme.positive : theme.negative }}>{d.diff === 0 ? '—' : fmt(d.diff)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setStep('input')} className="px-4 py-2 rounded-lg text-sm" style={{ background: theme.surfaceHover, color: theme.textMuted }}>Back</button>
            <button onClick={handleReconcile} className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: theme.positive, color: theme.bg }}>Confirm & Reconcile</button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="space-y-4">
          <div className="rounded-xl p-4" style={{ background: `${theme.positive}15`, border: `1px solid ${theme.positive}40` }}>
            <p className="font-semibold" style={{ color: theme.positive }}><CheckCircle size={16} className="inline mr-1" />Reconciliation complete!</p>
            <p className="text-sm mt-1" style={{ color: theme.textMuted }}>{results.length} adjustment(s) created.</p>
          </div>
          <button onClick={() => { setStep('input'); setActuals({}); api.getBalances().then(setAccounts); }} className="px-4 py-2 rounded-lg text-sm" style={{ background: theme.primary, color: theme.bg }}>Start Over</button>
        </div>
      )}

      {history.length > 0 && (
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <h3 className="font-semibold mb-3">Reconciliation History</h3>
          {history.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-2 text-sm" style={{ borderBottom: `1px solid ${theme.border}` }}>
              <div><p>{r.account?.name}</p><p className="text-xs" style={{ color: theme.textFaint }}>{formatDate(r.createdAt)}</p></div>
              <div className="text-right">
                <p style={{ color: r.adjustmentAmount >= 0 ? theme.positive : theme.negative }}>{fmt(r.adjustmentAmount)}</p>
                <p className="text-xs" style={{ color: theme.textFaint }}>{fmt(r.expectedBalance)} <ArrowRight size={12} className="inline" /> {fmt(r.actualBalance)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
