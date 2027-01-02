import { useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { InlineNotice, PageHeader } from '../components/ui';
import { Camera, Receipt, Loader2, Check, X, Pencil, Image as ImageIcon } from 'lucide-react';

type ParsedTx = {
  date: string;
  amount: number;
  type: string;
  note: string;
  payee: string;
  duplicate?: boolean;
};

export default function Scan() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [mode, setMode] = useState<'history' | 'receipt'>('history');
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<ParsedTx[]>([]);
  const [method, setMethod] = useState('');
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [result, setResult] = useState<{ imported: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<number | null>(null);

  const loadMeta = async () => {
    const [a, c] = await Promise.all([api.getAccounts(), api.getCategories()]);
    setAccounts(a);
    setCategories(c);
    if (a.length) setSelectedAccount(a[0].id);
    if (c.length) setSelectedCategory(c[0].id);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setResult(null);
    setError(null);
    setTransactions([]);
    try {
      if (!accounts.length) await loadMeta();
      if (mode === 'history') {
        const r = await api.scanHistory(file);
        setTransactions(r.transactions);
        setMethod(r.method);
      } else {
        const r = await api.scanReceipt(file);
        if (r.transaction) {
          setTransactions([r.transaction]);
          setMethod(r.method);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Could not parse image');
    }
    setLoading(false);
  };

  const remove = (i: number) => setTransactions((t) => t.filter((_, j) => j !== i));

  const update = (i: number, field: keyof ParsedTx, value: string | number) => {
    setTransactions((t) => t.map((tx, j) => (j === i ? { ...tx, [field]: value } : tx)));
  };

  const importAll = async () => {
    if (!selectedAccount || !selectedCategory) {
      setError('Select an account and default category');
      return;
    }
    setLoading(true);
    setError(null);
    let imported = 0;
    for (const tx of transactions) {
      try {
        await api.createTransaction({
          accountId: selectedAccount,
          categoryId: selectedCategory,
          amount: tx.amount,
          type: tx.type,
          date: tx.date,
          note: tx.note,
          payee: tx.payee,
        });
        imported++;
      } catch {
        // skip failed row so remaining scanned transactions still import
      }
    }
    setResult({ imported });
    setTransactions([]);
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scan"
        subtitle="Extract transactions from e-wallet history screenshots or paper receipts"
      />

      {error && <InlineNotice tone="warn" message={error} onDismiss={() => setError(null)} />}

      {/* Mode toggle */}
      <div
        className="inline-flex p-1 rounded-[10px] gap-1"
        style={{ background: theme.surface, border: `1px solid ${theme.border}` }}
      >
        {[
          { id: 'history' as const, label: 'E-wallet history', icon: Camera },
          { id: 'receipt' as const, label: 'Single receipt', icon: Receipt },
        ].map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setTransactions([]);
                setResult(null);
                setError(null);
              }}
              className="flex items-center gap-2 h-8 px-3 rounded-[6px] text-sm cursor-pointer transition-colors"
              style={{
                background: active ? theme.surfaceHover : 'transparent',
                color: active ? theme.text : theme.textMuted,
                fontWeight: active ? 500 : 400,
                border: `1px solid ${active ? theme.border : 'transparent'}`,
              }}
            >
              <m.icon
                size={16}
                strokeWidth={1.5}
                style={{ color: active ? theme.text : theme.textFaint }}
              />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Upload */}
      <div className="ui-card space-y-4">
        <p className="text-sm" style={{ color: theme.textMuted }}>
          {mode === 'history'
            ? 'Upload a screenshot of your e-wallet transaction history (GoPay, OVO, Dana, ShopeePay)'
            : 'Upload a photo of a thermal receipt or payment confirmation'}
        </p>
        <div className="flex flex-wrap gap-3">
          <label
            className="ui-btn ui-btn-primary flex-1 min-w-[160px]"
            style={{ opacity: loading ? 0.5 : 1, height: 40 }}
          >
            {loading ? (
              <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
            ) : (
              <Camera size={16} strokeWidth={1.5} />
            )}
            <span>{loading ? 'Processing' : 'Take photo'}</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFile}
              className="hidden"
              disabled={loading}
            />
          </label>
          <label
            className="ui-btn ui-btn-secondary flex-1 min-w-[160px]"
            style={{ opacity: loading ? 0.5 : 1, height: 40 }}
          >
            <ImageIcon size={16} strokeWidth={1.5} style={{ color: theme.textMuted }} />
            <span>From gallery</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
              disabled={loading}
            />
          </label>
        </div>
        {method && (
          <p className="text-xs num" style={{ color: theme.textFaint }}>
            Parsed via {method}
          </p>
        )}
      </div>

      {/* Results */}
      {transactions.length > 0 && (
        <>
          <div className="ui-card space-y-4">
            <p className="text-sm font-medium" style={{ color: theme.text }}>
              {transactions.length} transaction{transactions.length > 1 ? 's' : ''} detected —
              review before importing
            </p>
            <div className="flex flex-wrap gap-3">
              <label className="space-y-1.5">
                <span className="text-xs block" style={{ color: theme.textFaint }}>
                  Account
                </span>
                <select
                  value={selectedAccount}
                  onChange={(e) => setSelectedAccount(e.target.value)}
                  className="ui-input"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="text-xs block" style={{ color: theme.textFaint }}>
                  Default category
                </span>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="ui-input"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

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
                  <th className="py-3 px-4 text-left font-normal">Date</th>
                  <th className="py-3 px-4 text-right font-normal">Amount</th>
                  <th className="py-3 px-4 text-left font-normal">Type</th>
                  <th className="py-3 px-4 text-left font-normal">Note</th>
                  <th className="py-3 px-4 text-left font-normal">Payee</th>
                  <th className="py-3 px-4 w-20"></th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx, i) => (
                  <tr
                    key={i}
                    style={{
                      borderBottom: i < transactions.length - 1 ? `1px solid ${theme.border}` : 'none',
                      opacity: tx.duplicate ? 0.55 : 1,
                    }}
                  >
                    {editing === i ? (
                      <>
                        <td className="py-2 px-3">
                          <input
                            value={tx.date}
                            onChange={(e) => update(i, 'date', e.target.value)}
                            className="ui-input num w-28"
                            style={{ height: 30, fontSize: 12 }}
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            value={tx.amount}
                            onChange={(e) => update(i, 'amount', +e.target.value)}
                            className="ui-input num w-28 text-right"
                            style={{ height: 30, fontSize: 12 }}
                          />
                        </td>
                        <td className="py-2 px-3">
                          <select
                            value={tx.type}
                            onChange={(e) => update(i, 'type', e.target.value)}
                            className="ui-input"
                            style={{ height: 30, fontSize: 12 }}
                          >
                            <option>Expenses</option>
                            <option>Income</option>
                          </select>
                        </td>
                        <td className="py-2 px-3">
                          <input
                            value={tx.note}
                            onChange={(e) => update(i, 'note', e.target.value)}
                            className="ui-input w-full"
                            style={{ height: 30, fontSize: 12 }}
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            value={tx.payee}
                            onChange={(e) => update(i, 'payee', e.target.value)}
                            className="ui-input w-28"
                            style={{ height: 30, fontSize: 12 }}
                          />
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setEditing(null)}
                            className="ui-icon-btn"
                            aria-label="Done editing"
                          >
                            <Check size={16} strokeWidth={1.5} style={{ color: theme.positive }} />
                          </button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-2.5 px-4 text-xs num" style={{ color: theme.textFaint }}>
                          {tx.date}
                        </td>
                        <td
                          className="py-2.5 px-4 text-right font-medium num whitespace-nowrap"
                          style={{
                            color: tx.type === 'Income' ? theme.positive : theme.negative,
                          }}
                        >
                          {fmt(tx.amount)}
                        </td>
                        <td className="py-2.5 px-4 text-xs" style={{ color: theme.textFaint }}>
                          {tx.type}
                        </td>
                        <td className="py-2.5 px-4" style={{ color: theme.text }}>
                          {tx.duplicate && (
                            <span
                              className="text-xs num px-1.5 py-0.5 rounded-[4px] mr-2"
                              style={{
                                background: theme.surfaceHover,
                                color: theme.primary,
                                border: `1px solid ${theme.border}`,
                              }}
                            >
                              Duplicate
                            </span>
                          )}
                          {tx.note}
                        </td>
                        <td className="py-2.5 px-4" style={{ color: theme.textMuted }}>
                          {tx.payee}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setEditing(i)}
                              className="ui-icon-btn"
                              aria-label="Edit row"
                            >
                              <Pencil size={16} strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => remove(i)}
                              className="ui-icon-btn"
                              aria-label="Remove row"
                            >
                              <X size={16} strokeWidth={1.5} />
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={importAll}
            disabled={loading}
            className="ui-btn ui-btn-primary"
          >
            {loading
              ? 'Importing'
              : `Import ${transactions.length} transaction${transactions.length > 1 ? 's' : ''}`}
          </button>
        </>
      )}

      {result && (
        <InlineNotice
          tone="positive"
          message={`Imported ${result.imported} transaction${result.imported > 1 ? 's' : ''}`}
          onDismiss={() => setResult(null)}
        />
      )}
    </div>
  );
}
