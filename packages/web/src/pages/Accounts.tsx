import { useEffect, useState } from 'react';
import { api } from '../lib/api';

import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { Check, X, Trash2, ArrowRightLeft, ChevronUp, ChevronDown } from 'lucide-react';

export default function Accounts() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [accounts, setAccounts] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [color, setColor] = useState(0);
  const [assetType, setAssetType] = useState<'cash' | 'gold'>('cash');
  const [currency, setCurrencyField] = useState('IDR');
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [colorPicking, setColorPicking] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [showTransfer, setShowTransfer] = useState(false);
  const [tfFrom, setTfFrom] = useState('');
  const [tfTo, setTfTo] = useState('');
  const [tfAmount, setTfAmount] = useState('');
  const [tfNote, setTfNote] = useState('');

  const reload = () => api.getBalances().then(setAccounts);
  useEffect(() => { reload(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.createAccount({ name: name.trim(), color, assetType, currency });
    setName('');
    reload();
  };

  const saveRename = async (id: string) => {
    if (renameValue.trim()) await api.updateAccount(id, { name: renameValue.trim() });
    setRenaming(null);
    reload();
  };

  const saveColor = async (id: string, idx: number) => {
    await api.updateAccount(id, { color: idx });
    setColorPicking(null);
    reload();
  };

  const saveInitialBalance = async (id: string) => {
    await api.updateAccount(id, { initialBalance: parseFloat(editValue) || 0 });
    setEditing(null);
    reload();
  };

  const deleteAccount = async (id: string) => {
    if (!confirm('Delete this account? Transactions will be kept.')) return;
    await api.deleteAccount(id);
    reload();
  };

  const moveAccount = async (idx: number, dir: -1 | 1) => {
    const ids = accounts.map(a => a.id);
    const target = idx + dir;
    if (target < 0 || target >= ids.length) return;
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    await api.reorderAccounts(ids);
    reload();
  };

  const total = accounts.reduce((s, a) => s + a.balance, 0);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Accounts</h2>

      <div className="rounded-xl p-6" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
        <p className="text-sm" style={{ color: theme.textMuted }}>Total Balance</p>
        <p className="text-3xl font-bold" style={{ color: total >= 0 ? theme.positive : theme.negative }}>{fmt(total)}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {accounts.map((a, idx) => {
          const c = theme.accent[a.color % theme.accent.length];
          return (
            <div key={a.id} className="rounded-xl p-5" style={{ background: c }}>
              <div className="flex items-center justify-between">
                {renaming === a.id ? (
                  <input value={renameValue} onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={() => saveRename(a.id)} onKeyDown={(e) => e.key === 'Enter' && saveRename(a.id)}
                    className="text-sm font-medium bg-transparent outline-none" style={{ color: '#fff', borderBottom: '1px solid rgba(255,255,255,0.5)', width: '100%' }} autoFocus />
                ) : (
                  <p className="text-sm font-medium cursor-pointer" style={{ color: 'rgba(255,255,255,0.8)' }}
                    onClick={() => setColorPicking(colorPicking === a.id ? null : a.id)}
                    onDoubleClick={() => { setRenaming(a.id); setRenameValue(a.name); setColorPicking(null); }}>{a.name}</p>
                )}
                <button onClick={() => moveAccount(idx, -1)} style={{ color: 'rgba(255,255,255,0.4)' }}><ChevronUp size={14} /></button>
                <button onClick={() => moveAccount(idx, 1)} style={{ color: 'rgba(255,255,255,0.4)' }}><ChevronDown size={14} /></button>
                <button onClick={() => deleteAccount(a.id)} style={{ color: 'rgba(255,255,255,0.4)' }}><Trash2 size={14} /></button>
              </div>
              {colorPicking === a.id && (
                <div className="flex gap-1 mt-1">
                  {theme.accent.map((ac, i) => (
                    <button key={i} onClick={() => saveColor(a.id, i)} className="w-5 h-5 rounded-full" style={{ background: ac, border: a.color === i ? '2px solid #fff' : '2px solid transparent' }} />
                  ))}
                </div>
              )}
            <p className="text-2xl font-bold mt-1" style={{ color: '#fff' }}>{a.grams != null ? `${a.grams}g` : fmt(a.balance)}</p>
            {a.grams != null && <p className="text-xs" style={{ color: 'rgba(255,255,255,0.7)' }}>≈ {fmt(a.balance)}</p>}
            {editing === a.id ? (
              <div className="flex gap-1 mt-2">
                <input type="number" value={editValue} onChange={(e) => setEditValue(e.target.value)}
                  style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 6, padding: '4px 8px', fontSize: 12, width: '100%' }}
                  onKeyDown={(e) => e.key === 'Enter' && saveInitialBalance(a.id)} autoFocus />
                <button onClick={() => saveInitialBalance(a.id)} className="px-2 py-1 rounded text-xs" style={{ background: theme.primary, color: theme.bg }}><Check size={14} /></button>
                <button onClick={() => setEditing(null)} className="px-2 py-1 rounded text-xs" style={{ background: theme.surfaceHover, color: theme.textMuted }}><X size={14} /></button>
              </div>
            ) : (
              <p className="text-xs mt-2 cursor-pointer" style={{ color: 'rgba(255,255,255,0.6)' }}
                onClick={() => { setEditing(a.id); setEditValue(String(a.initialBalance || 0)); }}>
                {a.currency} · Initial: {a.assetType === 'gold' ? `${a.initialBalance || 0}g` : fmt(a.initialBalance || 0)}
              </p>
            )}
            </div>
          );
        })}
      </div>

      <form onSubmit={add} className="flex gap-2 items-end">
        <div className="flex-1">
          <label className="text-xs block mb-1" style={{ color: theme.textMuted }}>Account name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="New account..." style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14, width: '100%' }} />
        </div>
        <div>
          <label className="text-xs block mb-1" style={{ color: theme.textMuted }}>Type</label>
          <div className="flex gap-1">
            {(['cash', 'gold'] as const).map((t) => (
              <button key={t} type="button" onClick={() => setAssetType(t)} className="px-3 py-1.5 rounded text-xs capitalize"
                style={{ background: assetType === t ? theme.primary : theme.surfaceHover, color: assetType === t ? theme.bg : theme.textMuted }}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs block mb-1" style={{ color: theme.textMuted }}>Currency</label>
          <select value={currency} onChange={e => setCurrencyField(e.target.value)}
            style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '6px 10px', fontSize: 13 }}>
            {['IDR', 'USD', 'EUR', 'GBP', 'JPY', 'SGD', 'MYR'].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs block mb-1" style={{ color: theme.textMuted }}>Color</label>
          <div className="flex gap-1">
            {theme.accent.map((c, i) => (
              <button key={i} type="button" onClick={() => setColor(i)} className="w-7 h-7 rounded-full" style={{ background: c, border: color === i ? `2px solid ${theme.text}` : '2px solid transparent' }} />
            ))}
          </div>
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: theme.primary, color: theme.bg }}>Add</button>
      </form>

      <div className="space-y-3">
        <button onClick={() => setShowTransfer(!showTransfer)} className="flex items-center gap-2 text-sm font-semibold" style={{ color: theme.primary }}>
          <ArrowRightLeft size={16} /> Transfer Between Accounts
        </button>
        {showTransfer && (
          <form onSubmit={async (e) => {
            e.preventDefault();
            if (!tfFrom || !tfTo || !tfAmount || tfFrom === tfTo) return;
            await api.createTransfer({ fromAccountId: tfFrom, toAccountId: tfTo, amount: parseFloat(tfAmount) });
            setTfAmount(''); setTfNote(''); setShowTransfer(false); reload();
          }} className="rounded-xl p-4 space-y-3" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
            <div className="flex gap-2 items-center">
              <select value={tfFrom} onChange={e => setTfFrom(e.target.value)} style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14, flex: 1 }}>
                <option value="">From...</option>
                {accounts.map(a => <option key={a.id} value={a.id}>{a.name}{a.hidden ? ' (hidden)' : ''}</option>)}
              </select>
              <ArrowRightLeft size={18} style={{ color: theme.textFaint, flexShrink: 0 }} />
              <select value={tfTo} onChange={e => setTfTo(e.target.value)} style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14, flex: 1 }}>
                <option value="">To...</option>
                {accounts.map(a => <option key={a.id} value={a.id}>{a.name}{a.hidden ? ' (hidden)' : ''}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <input type="number" value={tfAmount} onChange={e => setTfAmount(e.target.value)} placeholder="Amount"
                style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14, flex: 1 }} />
              <input type="text" value={tfNote} onChange={e => setTfNote(e.target.value)} placeholder="Note (optional)"
                style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14, flex: 1 }} />
              <button type="submit" className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: theme.primary, color: theme.bg }}>Transfer</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
