import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { Check, X, Trash2, Pencil, ChevronUp, ChevronDown } from 'lucide-react';

export default function Accounts() {
  const { theme } = useTheme();
  const [accounts, setAccounts] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [color, setColor] = useState(0);
  const [assetType, setAssetType] = useState<'cash' | 'gold'>('cash');
  const [currency, setCurrencyField] = useState('IDR');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [colorPicking, setColorPicking] = useState<string | null>(null);

  const reload = () => api.getAccounts().then(setAccounts);
  useEffect(() => { reload(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.createAccount({ name: name.trim(), color, assetType, currency });
    setName(''); reload();
  };

  const saveRename = async (id: string) => {
    if (renameValue.trim()) await api.updateAccount(id, { name: renameValue.trim() });
    setRenaming(null); reload();
  };

  const saveColor = async (id: string, idx: number) => {
    await api.updateAccount(id, { color: idx });
    setColorPicking(null); reload();
  };

  const toggleHidden = async (id: string, hidden: boolean) => {
    await api.updateAccount(id, { hidden: !hidden }); reload();
  };

  const deleteAccount = async (id: string) => {
    if (!confirm('Delete this account? Transactions will be kept.')) return;
    await api.deleteAccount(id); reload();
  };

  const moveAccount = async (idx: number, dir: -1 | 1) => {
    const ids = accounts.map(a => a.id);
    const target = idx + dir;
    if (target < 0 || target >= ids.length) return;
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    await api.reorderAccounts(ids); reload();
  };

  const inp = { background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14 };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Accounts</h2>

      <div className="space-y-1">
        {accounts.map((a, idx) => {
          const accent = theme.accent[a.color % theme.accent.length];
          return (
            <div key={a.id} className="flex items-center gap-3 p-3 rounded-lg" style={{ background: theme.surface, border: `1px solid ${theme.border}`, borderLeft: `4px solid ${accent}`, opacity: a.hidden ? 0.5 : 1 }}>
              <div className="flex-1 min-w-0">
                {renaming === a.id ? (
                  <div className="flex gap-1">
                    <input value={renameValue} onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && saveRename(a.id)}
                      style={{ ...inp, padding: '4px 8px', fontSize: 13, flex: 1 }} autoFocus />
                    <button onClick={() => saveRename(a.id)} style={{ color: theme.positive }}><Check size={14} /></button>
                    <button onClick={() => setRenaming(null)} style={{ color: theme.textFaint }}><X size={14} /></button>
                  </div>
                ) : (
                  <div>
                    <span className="font-medium">{a.name}</span>
                    <span className="text-xs ml-2" style={{ color: theme.textFaint }}>{a.currency} · {a.assetType}</span>
                    {a.hidden && <span className="text-xs ml-2" style={{ color: theme.textFaint }}>(hidden)</span>}
                  </div>
                )}
                {colorPicking === a.id && (
                  <div className="flex gap-1 mt-1">
                    {theme.accent.map((c, i) => (
                      <button key={i} onClick={() => saveColor(a.id, i)} className="w-5 h-5 rounded-full"
                        style={{ background: c, border: a.color === i ? `2px solid ${theme.text}` : '2px solid transparent' }} />
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-1 items-center">
                <button onClick={() => setColorPicking(colorPicking === a.id ? null : a.id)} className="w-5 h-5 rounded-full" style={{ background: accent }} title="Color" />
                <button onClick={() => { setRenaming(a.id); setRenameValue(a.name); }} style={{ color: theme.textFaint }} title="Rename"><Pencil size={14} /></button>
                <button onClick={() => toggleHidden(a.id, a.hidden)} className="text-xs px-2 py-1 rounded" style={{ background: theme.surfaceHover, color: theme.textMuted }}>{a.hidden ? 'Show' : 'Hide'}</button>
                <button onClick={() => moveAccount(idx, -1)} style={{ color: theme.textFaint }}><ChevronUp size={14} /></button>
                <button onClick={() => moveAccount(idx, 1)} style={{ color: theme.textFaint }}><ChevronDown size={14} /></button>
                <button onClick={() => deleteAccount(a.id)} style={{ color: theme.textFaint }}><Trash2 size={14} /></button>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={add} className="rounded-xl p-4 space-y-3" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
        <p className="text-sm font-semibold" style={{ color: theme.textMuted }}>Add Account</p>
        <div className="flex gap-2 flex-wrap">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Account name..." style={{ ...inp, flex: 1 }} />
          <div className="flex gap-1">
            {(['cash', 'gold'] as const).map((t) => (
              <button key={t} type="button" onClick={() => setAssetType(t)} className="px-3 py-1.5 rounded text-xs capitalize"
                style={{ background: assetType === t ? theme.primary : theme.surfaceHover, color: assetType === t ? theme.bg : theme.textMuted }}>{t}</button>
            ))}
          </div>
          <select value={currency} onChange={e => setCurrencyField(e.target.value)} style={inp}>
            {['IDR', 'USD', 'EUR', 'GBP', 'JPY', 'SGD', 'MYR'].map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="flex gap-1">
          {theme.accent.map((c, i) => (
            <button key={i} type="button" onClick={() => setColor(i)} className="w-6 h-6 rounded-full"
              style={{ background: c, border: color === i ? `2px solid ${theme.text}` : '2px solid transparent' }} />
          ))}
          <button type="submit" className="ml-auto px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: theme.primary, color: theme.bg }}>Add</button>
        </div>
      </form>
    </div>
  );
}
