import { useState, useRef } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { Camera, Receipt, Loader2, Check, X, Edit2 } from 'lucide-react';

type ParsedTx = { date: string; amount: number; type: string; note: string; payee: string; duplicate?: boolean };

export default function Scan() {
  const { theme } = useTheme();
  const [mode, setMode] = useState<'history' | 'receipt'>('history');
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<ParsedTx[]>([]);
  const [method, setMethod] = useState('');
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [result, setResult] = useState<{ imported: number } | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadMeta = async () => {
    const [a, c] = await Promise.all([api.getAccounts(), api.getCategories()]);
    setAccounts(a); setCategories(c);
    if (a.length) setSelectedAccount(a[0].id);
    if (c.length) setSelectedCategory(c[0].id);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true); setResult(null); setTransactions([]);
    try {
      if (!accounts.length) await loadMeta();
      if (mode === 'history') {
        const r = await api.scanHistory(file);
        setTransactions(r.transactions); setMethod(r.method);
      } else {
        const r = await api.scanReceipt(file);
        if (r.transaction) { setTransactions([r.transaction]); setMethod(r.method); }
      }
    } catch (err: any) { alert(err.message); }
    setLoading(false);
  };

  const remove = (i: number) => setTransactions(t => t.filter((_, j) => j !== i));

  const update = (i: number, field: keyof ParsedTx, value: string | number) => {
    setTransactions(t => t.map((tx, j) => j === i ? { ...tx, [field]: value } : tx));
  };

  const importAll = async () => {
    if (!selectedAccount || !selectedCategory) { alert('Select account and category'); return; }
    setLoading(true);
    let imported = 0;
    for (const tx of transactions) {
      try {
        await api.createTransaction({
          accountId: selectedAccount, categoryId: selectedCategory,
          amount: tx.amount, type: tx.type, date: tx.date, note: tx.note, payee: tx.payee,
        });
        imported++;
      } catch {}
    }
    setResult({ imported }); setTransactions([]); setLoading(false);
  };

  const sel = { background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 6, padding: '6px 10px', fontSize: 13 };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Scan</h2>

      {/* Mode toggle */}
      <div className="flex gap-2">
        {[{ id: 'history' as const, label: 'E-Wallet History', icon: Camera }, { id: 'receipt' as const, label: 'Single Receipt', icon: Receipt }].map(m => (
          <button key={m.id} onClick={() => { setMode(m.id); setTransactions([]); setResult(null); }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            style={{ background: mode === m.id ? theme.primary : theme.surface, color: mode === m.id ? theme.bg : theme.textMuted, border: `1px solid ${theme.border}` }}>
            <m.icon size={16} />{m.label}
          </button>
        ))}
      </div>

      {/* Upload */}
      <div className="rounded-xl p-6" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
        <p className="text-sm mb-3" style={{ color: theme.textMuted }}>
          {mode === 'history' ? 'Upload a screenshot of your e-wallet transaction history (GoPay, OVO, Dana, ShopeePay, etc.)' : 'Upload a photo of a receipt or payment confirmation'}
        </p>
        <label className="flex items-center gap-3 cursor-pointer">
          {loading ? <Loader2 size={20} className="animate-spin" style={{ color: theme.primary }} /> : <Camera size={20} style={{ color: theme.primary }} />}
          <span style={{ color: theme.textMuted }}>{loading ? 'Processing...' : 'Choose image...'}</span>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={handleFile} className="hidden" disabled={loading} />
        </label>
        {method && <p className="text-xs mt-2" style={{ color: theme.textFaint }}>Parsed via: {method}</p>}
      </div>

      {/* Results */}
      {transactions.length > 0 && (
        <>
          <div className="rounded-xl p-4 space-y-3" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
            <p className="font-semibold text-sm" style={{ color: theme.textMuted }}>
              {transactions.length} transaction{transactions.length > 1 ? 's' : ''} detected — review and edit before importing
            </p>
            <div className="flex gap-3 flex-wrap">
              <label className="space-y-1">
                <span className="text-xs" style={{ color: theme.textFaint }}>Account</span>
                <select value={selectedAccount} onChange={e => setSelectedAccount(e.target.value)} style={sel}>
                  {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs" style={{ color: theme.textFaint }}>Default Category</span>
                <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)} style={sel}>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            </div>
          </div>

          <div className="rounded-xl overflow-hidden" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
            <table className="w-full text-sm">
              <thead><tr>
                {['Date', 'Amount', 'Type', 'Note', 'Payee', ''].map(h => (
                  <th key={h} className="p-2 text-left text-xs" style={{ color: theme.textMuted }}>{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {transactions.map((tx, i) => (
                  <tr key={i} style={{ borderTop: `1px solid ${theme.border}`, opacity: tx.duplicate ? 0.5 : 1 }}>
                    {editing === i ? (
                      <>
                        <td className="p-2"><input value={tx.date} onChange={e => update(i, 'date', e.target.value)} className="w-24 px-1 rounded" style={{ background: theme.surfaceHover, color: theme.text }} /></td>
                        <td className="p-2"><input type="number" value={tx.amount} onChange={e => update(i, 'amount', +e.target.value)} className="w-24 px-1 rounded" style={{ background: theme.surfaceHover, color: theme.text }} /></td>
                        <td className="p-2"><select value={tx.type} onChange={e => update(i, 'type', e.target.value)} style={{ ...sel, padding: '2px 6px' }}><option>Expenses</option><option>Income</option></select></td>
                        <td className="p-2"><input value={tx.note} onChange={e => update(i, 'note', e.target.value)} className="w-full px-1 rounded" style={{ background: theme.surfaceHover, color: theme.text }} /></td>
                        <td className="p-2"><input value={tx.payee} onChange={e => update(i, 'payee', e.target.value)} className="w-24 px-1 rounded" style={{ background: theme.surfaceHover, color: theme.text }} /></td>
                        <td className="p-2"><button onClick={() => setEditing(null)}><Check size={14} style={{ color: theme.positive }} /></button></td>
                      </>
                    ) : (
                      <>
                        <td className="p-2" style={{ color: theme.textFaint }}>{tx.date}</td>
                        <td className="p-2 font-mono" style={{ color: tx.type === 'Income' ? theme.positive : theme.negative }}>{tx.amount.toLocaleString()}</td>
                        <td className="p-2" style={{ color: theme.textFaint }}>{tx.type}</td>
                        <td className="p-2" style={{ color: theme.text }}>
                          {tx.duplicate && <span className="text-xs px-1.5 py-0.5 rounded mr-1" style={{ background: '#f5a62330', color: '#f5a623' }}>duplicate?</span>}
                          {tx.note}
                        </td>
                        <td className="p-2" style={{ color: theme.textMuted }}>{tx.payee}</td>
                        <td className="p-2 flex gap-1">
                          <button onClick={() => setEditing(i)}><Edit2 size={14} style={{ color: theme.textMuted }} /></button>
                          <button onClick={() => remove(i)}><X size={14} style={{ color: theme.negative }} /></button>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button onClick={importAll} disabled={loading} className="px-6 py-2 rounded-lg text-sm font-semibold"
            style={{ background: theme.primary, color: theme.bg, opacity: loading ? 0.5 : 1 }}>
            {loading ? 'Importing...' : `Import ${transactions.length} Transaction${transactions.length > 1 ? 's' : ''}`}
          </button>
        </>
      )}

      {result && (
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <p style={{ color: theme.positive }}>✓ Imported {result.imported} transaction{result.imported > 1 ? 's' : ''}</p>
        </div>
      )}
    </div>
  );
}
