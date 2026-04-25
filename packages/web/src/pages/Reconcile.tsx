import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatRupiah, formatDate } from '../lib/utils';

type Step = 'input' | 'preview' | 'done';

export default function Reconcile() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [actuals, setActuals] = useState<Record<string, string>>({});
  const [step, setStep] = useState<Step>('input');
  const [results, setResults] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    api.getBalances().then(setAccounts);
    api.getReconciliations().then(setHistory);
  }, []);

  const diffs = accounts.map((a) => {
    const actual = parseFloat(actuals[a.id] || '') || 0;
    return { ...a, actual, diff: actual - a.balance };
  }).filter((a) => actuals[a.id] !== undefined && actuals[a.id] !== '');

  const handleReconcile = async () => {
    const res = [];
    for (const d of diffs) {
      if (d.diff === 0) continue;
      const r = await api.reconcile({ accountId: d.id, actualBalance: d.actual });
      res.push(r);
    }
    setResults(res);
    setStep('done');
    api.getReconciliations().then(setHistory);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Balance Reconciliation</h2>

      {step === 'input' && (
        <div className="space-y-4">
          <p className="text-gray-400 text-sm">Enter your current real balance for each account. Leave blank to skip.</p>
          <div className="space-y-3">
            {accounts.map((a) => (
              <div key={a.id} className="bg-gray-900 rounded-xl p-4 border border-gray-800 flex items-center gap-4">
                <div className="flex-1">
                  <p className="font-medium">{a.name}</p>
                  <p className="text-sm text-gray-400">Calculated: <span className={a.balance >= 0 ? 'text-green-400' : 'text-red-400'}>{formatRupiah(a.balance)}</span></p>
                </div>
                <input
                  type="number"
                  step="any"
                  placeholder="Actual balance"
                  value={actuals[a.id] || ''}
                  onChange={(e) => setActuals((p) => ({ ...p, [a.id]: e.target.value }))}
                  className="bg-gray-800 rounded px-3 py-2 text-sm border border-gray-700 w-48 text-right"
                />
              </div>
            ))}
          </div>
          <button onClick={() => setStep('preview')} disabled={diffs.length === 0} className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm disabled:opacity-30">
            Preview Adjustments
          </button>
        </div>
      )}

      {step === 'preview' && (
        <div className="space-y-4">
          <p className="text-gray-400 text-sm">Review the adjustments that will be created:</p>
          <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-gray-400 text-left">
                  <th className="p-3">Account</th>
                  <th className="p-3 text-right">Calculated</th>
                  <th className="p-3 text-right">Actual</th>
                  <th className="p-3 text-right">Adjustment</th>
                </tr>
              </thead>
              <tbody>
                {diffs.map((d) => (
                  <tr key={d.id} className="border-b border-gray-800/50">
                    <td className="p-3">{d.name}</td>
                    <td className="p-3 text-right text-gray-400">{formatRupiah(d.balance)}</td>
                    <td className="p-3 text-right">{formatRupiah(d.actual)}</td>
                    <td className={`p-3 text-right font-semibold ${d.diff >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {d.diff === 0 ? '—' : formatRupiah(d.diff)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setStep('input')} className="px-4 py-2 bg-gray-800 rounded-lg text-sm">Back</button>
            <button onClick={handleReconcile} className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-sm">Confirm & Reconcile</button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="space-y-4">
          <div className="bg-green-900/30 border border-green-800 rounded-xl p-4">
            <p className="text-green-400 font-semibold">✓ Reconciliation complete!</p>
            <p className="text-sm text-gray-400 mt-1">{results.length} adjustment(s) created.</p>
          </div>
          <button onClick={() => { setStep('input'); setActuals({}); api.getBalances().then(setAccounts); }} className="px-4 py-2 bg-blue-600 rounded-lg text-sm">
            Start Over
          </button>
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
          <h3 className="font-semibold mb-3">Reconciliation History</h3>
          <div className="space-y-2">
            {history.map((r) => (
              <div key={r.id} className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0 text-sm">
                <div>
                  <p>{r.account?.name}</p>
                  <p className="text-xs text-gray-500">{formatDate(r.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className={r.adjustmentAmount >= 0 ? 'text-green-400' : 'text-red-400'}>{formatRupiah(r.adjustmentAmount)}</p>
                  <p className="text-xs text-gray-500">{formatRupiah(r.expectedBalance)} → {formatRupiah(r.actualBalance)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
