import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { ColorStampPicker, LedgerStamp, PageHeader } from '../components/ui';
import { Check, X, Trash2, Pencil, ChevronUp, ChevronDown, Eye, EyeOff } from 'lucide-react';

export default function Accounts() {
  const { theme } = useTheme();
  const [accounts, setAccounts] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [color, setColor] = useState(0);
  const [assetType, setAssetType] = useState<'cash' | 'gold'>('cash');
  const [currency, setCurrencyField] = useState('IDR');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const reload = () => api.getAccounts().then(setAccounts);
  useEffect(() => {
    reload();
  }, []);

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
    reload();
  };

  const toggleHidden = async (id: string, hidden: boolean) => {
    await api.updateAccount(id, { hidden: !hidden });
    reload();
  };

  const deleteAccount = async (id: string) => {
    if (!confirm('Delete this account? Transactions will be kept.')) return;
    await api.deleteAccount(id);
    reload();
  };

  const moveAccount = async (idx: number, dir: -1 | 1) => {
    const ids = accounts.map((a) => a.id);
    const target = idx + dir;
    if (target < 0 || target >= ids.length) return;
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    await api.reorderAccounts(ids);
    reload();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts"
        subtitle={`${accounts.length} configured account${accounts.length === 1 ? '' : 's'}`}
      />

      <div
        className="rounded-[12px] overflow-visible"
        style={{ background: theme.surface, border: `1px solid ${theme.border}` }}
      >
        {accounts.map((a, idx) => {
          const accent = theme.accent[a.color % theme.accent.length];
          const isGold = a.assetType === 'gold';
          return (
            <div
              key={a.id}
              className="flex items-center gap-3 px-4 py-3 ui-row-hover"
              style={{
                borderBottom: idx < accounts.length - 1 ? `1px solid ${theme.border}` : 'none',
                opacity: a.hidden ? 0.5 : 1,
              }}
            >
              <ColorStampPicker
                colors={theme.accent}
                value={a.color}
                onChange={(i) => saveColor(a.id, i)}
                label={`Change color for ${a.name}`}
              />

              <div className="flex-1 min-w-0">
                {renaming === a.id ? (
                  <div className="flex items-center gap-2">
                    <input
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && saveRename(a.id)}
                      className="ui-input flex-1"
                      style={{ height: 32 }}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => saveRename(a.id)}
                      className="ui-icon-btn"
                      aria-label="Save name"
                    >
                      <Check size={16} strokeWidth={1.5} style={{ color: theme.positive }} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenaming(null)}
                      className="ui-icon-btn"
                      aria-label="Cancel rename"
                    >
                      <X size={16} strokeWidth={1.5} />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-medium truncate" style={{ color: theme.text }}>
                      {a.name}
                    </span>
                    <span
                      className="text-xs num shrink-0"
                      style={{ color: isGold ? theme.primary : theme.textFaint }}
                    >
                      {a.currency} · {isGold ? 'Gold' : 'Cash'}
                    </span>
                    {a.hidden && (
                      <span className="text-xs shrink-0" style={{ color: theme.textFaint }}>
                        Hidden
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setRenaming(a.id);
                    setRenameValue(a.name);
                  }}
                  className="ui-icon-btn"
                  title="Rename"
                >
                  <Pencil size={16} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => toggleHidden(a.id, a.hidden)}
                  className="ui-icon-btn"
                  title={a.hidden ? 'Show account' : 'Hide account'}
                >
                  {a.hidden ? (
                    <EyeOff size={16} strokeWidth={1.5} />
                  ) : (
                    <Eye size={16} strokeWidth={1.5} />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => moveAccount(idx, -1)}
                  className="ui-icon-btn"
                  title="Move up"
                >
                  <ChevronUp size={16} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => moveAccount(idx, 1)}
                  className="ui-icon-btn"
                  title="Move down"
                >
                  <ChevronDown size={16} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => deleteAccount(a.id)}
                  className="ui-icon-btn"
                  title="Delete account"
                >
                  <Trash2 size={16} strokeWidth={1.5} />
                </button>
              </div>
            </div>
          );
        })}
        {accounts.length === 0 && (
          <p className="p-8 text-center text-sm" style={{ color: theme.textFaint }}>
            No accounts yet
          </p>
        )}
      </div>

      <form onSubmit={add} className="ui-card space-y-4">
        <p className="text-[15px] font-medium" style={{ color: theme.text }}>
          Add account
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Account name"
            className="ui-input flex-1 min-w-[200px]"
          />
          <div
            className="inline-flex p-0.5 rounded-[8px] gap-0.5"
            style={{ background: theme.bg, border: `1px solid ${theme.border}` }}
          >
            {(['cash', 'gold'] as const).map((t) => {
              const active = assetType === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAssetType(t)}
                  className="h-8 px-3 rounded-[6px] text-xs cursor-pointer transition-colors"
                  style={{
                    background: active ? theme.surfaceHover : 'transparent',
                    color: active ? theme.text : theme.textMuted,
                    fontWeight: active ? 500 : 400,
                  }}
                >
                  {t === 'cash' ? 'Cash' : 'Gold'}
                </button>
              );
            })}
          </div>
          <select
            value={currency}
            onChange={(e) => setCurrencyField(e.target.value)}
            className="ui-input num"
          >
            {['IDR', 'USD', 'EUR', 'GBP', 'JPY', 'SGD', 'MYR'].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs" style={{ color: theme.textFaint }}>
              Stamp
            </span>
            <div className="flex items-center gap-1.5">
              {theme.accent.map((c, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setColor(i)}
                  className="w-4 h-4 rounded-[3px] cursor-pointer"
                  aria-label={`Color ${i + 1}`}
                  style={{
                    background: c,
                    outline: color === i ? `1.5px solid ${theme.text}` : 'none',
                    outlineOffset: 1,
                  }}
                />
              ))}
            </div>
          </div>
          <button type="submit" className="ui-btn ui-btn-primary">
            <LedgerStamp color={theme.accent[color % theme.accent.length]} size={6} />
            <span>Add account</span>
          </button>
        </div>
      </form>
    </div>
  );
}
