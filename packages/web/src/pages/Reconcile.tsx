import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatDate } from '../lib/utils';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { InlineNotice, LedgerStamp, PageHeader } from '../components/ui';
import { ArrowRight } from 'lucide-react';

type Step = 'input' | 'preview' | 'done';

export default function Reconcile() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [accounts, setAccounts] = useState<any[]>([]);
  const [actuals, setActuals] = useState<Record<string, string>>({});
  const [step, setStep] = useState<Step>('input');
  const [results, setResults] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    api.getBalances().then(setAccounts);
    api.getReconciliations().then(setHistory);
  }, []);

  const diffs = accounts
    .map((a) => {
      const actual = parseFloat(actuals[a.id] || '') || 0;
      return { ...a, actual, diff: actual - a.balance };
    })
    .filter((a) => actuals[a.id] !== undefined && actuals[a.id] !== '');

  const handleReconcile = async () => {
    const res = [];
    for (const d of diffs) {
      if (d.diff === 0) continue;
      res.push(await api.reconcile({ accountId: d.id, actualBalance: d.actual }));
    }
    setResults(res);
    setStep('done');
    api.getReconciliations().then(setHistory);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reconcile"
        subtitle="Compare ledger balances against real account statements"
      />

      {step === 'input' && (
        <div className="space-y-4">
          <p className="text-sm" style={{ color: theme.textMuted }}>
            Enter your current actual balance for each account to adjust. Leave blank to skip.
          </p>
          <div
            className="rounded-[12px] overflow-hidden"
            style={{ background: theme.surface, border: `1px solid ${theme.border}` }}
          >
            {accounts.map((a, idx) => {
              const stamp = theme.accent[a.color % theme.accent.length];
              return (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                  style={{
                    borderBottom: idx < accounts.length - 1 ? `1px solid ${theme.border}` : 'none',
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <LedgerStamp color={stamp} gold={a.assetType === 'gold'} />
                      <p className="text-sm font-medium truncate" style={{ color: theme.text }}>
                        {a.name}
                      </p>
                    </div>
                    <p className="text-xs mt-1 num" style={{ color: theme.textFaint }}>
                      Calculated{' '}
                      <span style={{ color: a.balance >= 0 ? theme.positive : theme.negative }}>
                        {fmt(a.balance)}
                      </span>
                    </p>
                  </div>
                  <input
                    type="number"
                    step="any"
                    placeholder="Actual balance"
                    value={actuals[a.id] || ''}
                    onChange={(e) => setActuals((p) => ({ ...p, [a.id]: e.target.value }))}
                    className="ui-input num w-48 text-right"
                  />
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setStep('preview')}
            disabled={diffs.length === 0}
            className="ui-btn ui-btn-primary"
          >
            Preview adjustments
          </button>
        </div>
      )}

      {step === 'preview' && (
        <div className="space-y-4">
          <p className="text-sm" style={{ color: theme.textMuted }}>
            Review pending adjustments
          </p>
          <div
            className="rounded-[12px] overflow-x-auto"
            style={{ background: theme.surface, border: `1px solid ${theme.border}` }}
          >
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr
                  className="text-xs font-normal"
                  style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textFaint }}
                >
                  <th className="py-3 px-4 text-left font-normal">Account</th>
                  <th className="py-3 px-4 text-right font-normal">Calculated</th>
                  <th className="py-3 px-4 text-right font-normal">Actual</th>
                  <th className="py-3 px-4 text-right font-normal">Adjustment</th>
                </tr>
              </thead>
              <tbody>
                {diffs.map((d, idx) => (
                  <tr
                    key={d.id}
                    style={{
                      borderBottom: idx < diffs.length - 1 ? `1px solid ${theme.border}` : 'none',
                    }}
                  >
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-2" style={{ color: theme.text }}>
                        <LedgerStamp
                          color={theme.accent[d.color % theme.accent.length]}
                          gold={d.assetType === 'gold'}
                        />
                        <span>{d.name}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right num" style={{ color: theme.textMuted }}>
                      {fmt(d.balance)}
                    </td>
                    <td className="py-3 px-4 text-right num" style={{ color: theme.text }}>
                      {fmt(d.actual)}
                    </td>
                    <td
                      className="py-3 px-4 text-right font-medium num"
                      style={{
                        color:
                          d.diff === 0
                            ? theme.textFaint
                            : d.diff > 0
                              ? theme.positive
                              : theme.negative,
                      }}
                    >
                      {d.diff === 0 ? '—' : d.diff > 0 ? `+${fmt(d.diff)}` : fmt(d.diff)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStep('input')}
              className="ui-btn ui-btn-secondary"
            >
              Back
            </button>
            <button type="button" onClick={handleReconcile} className="ui-btn ui-btn-primary">
              Confirm reconciliation
            </button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="space-y-4">
          <InlineNotice
            tone="positive"
            message={`Reconciliation saved — ${results.length} adjustment${results.length === 1 ? '' : 's'} created`}
          />
          <button
            type="button"
            onClick={() => {
              setStep('input');
              setActuals({});
              api.getBalances().then(setAccounts);
            }}
            className="ui-btn ui-btn-secondary"
          >
            Reconcile another
          </button>
        </div>
      )}

      {history.length > 0 && (
        <div className="ui-card space-y-3">
          <h2 className="text-[15px] font-medium" style={{ color: theme.text }}>
            Reconciliation history
          </h2>
          <div>
            {history.map((r, idx) => (
              <div
                key={r.id}
                className="flex items-center justify-between py-2.5 text-sm"
                style={{
                  borderBottom: idx < history.length - 1 ? `1px solid ${theme.border}` : 'none',
                }}
              >
                <div>
                  <p style={{ color: theme.text }}>{r.account?.name}</p>
                  <p className="text-xs num mt-0.5" style={{ color: theme.textFaint }}>
                    {formatDate(r.createdAt)}
                  </p>
                </div>
                <div className="text-right num">
                  <p
                    className="font-medium"
                    style={{
                      color: r.adjustmentAmount >= 0 ? theme.positive : theme.negative,
                    }}
                  >
                    {r.adjustmentAmount > 0
                      ? `+${fmt(r.adjustmentAmount)}`
                      : fmt(r.adjustmentAmount)}
                  </p>
                  <p
                    className="text-xs flex items-center justify-end gap-1 mt-0.5"
                    style={{ color: theme.textFaint }}
                  >
                    <span>{fmt(r.expectedBalance)}</span>
                    <ArrowRight size={12} strokeWidth={1.5} />
                    <span>{fmt(r.actualBalance)}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
