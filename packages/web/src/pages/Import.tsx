import { useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { InlineNotice, PageHeader } from '../components/ui';
import { Upload } from 'lucide-react';

const FIELDS = ['date', 'amount', 'type', 'note', 'accountName', 'categoryName', 'payee'];

const FIELD_LABELS: Record<string, string> = {
  date: 'Date',
  amount: 'Amount',
  type: 'Type',
  note: 'Note',
  accountName: 'Account',
  categoryName: 'Category',
  payee: 'Payee',
};

export default function Import() {
  const { theme } = useTheme();
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<string, number>>({});
  const [result, setResult] = useState<{ imported: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const parseCSV = (text: string) => {
    const lines = text.split('\n').filter((l) => l.trim());
    const parse = (line: string) => {
      const out: string[] = [];
      let current = '';
      let inQuotes = false;
      for (const ch of line) {
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
          out.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
      out.push(current.trim());
      return out;
    };
    const parsedHeaders = parse(lines[0]);
    setHeaders(parsedHeaders);
    setRows(lines.slice(1).map(parse));
    const h = parsedHeaders.map((s) => s.toLowerCase());
    const auto: Record<string, number> = {};
    FIELDS.forEach((f) => {
      const idx = h.findIndex((col) => col.includes(f.toLowerCase().replace('name', '')));
      if (idx >= 0) auto[f] = idx;
    });
    setMapping(auto);
    setError(null);
    setResult(null);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => parseCSV(reader.result as string);
    reader.readAsText(file);
  };

  const submit = async () => {
    if (
      mapping.date === undefined ||
      mapping.amount === undefined ||
      mapping.accountName === undefined ||
      mapping.categoryName === undefined
    ) {
      setError('Map at least date, amount, account, and category before importing');
      return;
    }
    setError(null);
    const r = await api.importTransactions({ rows, mapping });
    setResult(r);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Import CSV" subtitle="Map bank or wallet CSV columns to ledger entries" />

      {error && <InlineNotice tone="warn" message={error} onDismiss={() => setError(null)} />}

      <div className="ui-card">
        <label className="flex items-center gap-3 cursor-pointer">
          <Upload size={16} strokeWidth={1.5} style={{ color: theme.textMuted }} />
          <span className="text-sm font-medium" style={{ color: theme.text }}>
            Choose CSV file
          </span>
          <span className="text-xs ml-auto" style={{ color: theme.textFaint }}>
            .csv
          </span>
          <input type="file" accept=".csv" onChange={handleFile} className="hidden" />
        </label>
      </div>

      {headers.length > 0 && (
        <>
          <div className="ui-card space-y-4">
            <div className="flex items-baseline justify-between">
              <p className="text-[15px] font-medium" style={{ color: theme.text }}>
                Map columns
              </p>
              <span className="text-xs num" style={{ color: theme.textFaint }}>
                {rows.length} rows detected
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {FIELDS.map((f) => (
                <label key={f} className="space-y-1.5">
                  <span className="text-xs block" style={{ color: theme.textFaint }}>
                    {FIELD_LABELS[f]}
                  </span>
                  <select
                    value={mapping[f] ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMapping((m) => {
                        const next = { ...m };
                        if (val === '') delete next[f];
                        else next[f] = parseInt(val);
                        return next;
                      });
                    }}
                    className="ui-input w-full"
                  >
                    <option value="">—</option>
                    {headers.map((h, i) => (
                      <option key={i} value={i}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </div>

          <div
            className="rounded-[12px] overflow-x-auto"
            style={{ background: theme.surface, border: `1px solid ${theme.border}` }}
          >
            <p className="px-4 py-3 text-xs" style={{ color: theme.textFaint }}>
              Preview (first 5 rows)
            </p>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr style={{ borderTop: `1px solid ${theme.border}`, borderBottom: `1px solid ${theme.border}` }}>
                  {headers.map((h, i) => (
                    <th key={i} className="py-2.5 px-4 text-left font-normal" style={{ color: theme.textMuted }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 5).map((r, i) => (
                  <tr
                    key={i}
                    style={{
                      borderBottom: i < Math.min(rows.length, 5) - 1 ? `1px solid ${theme.border}` : 'none',
                    }}
                  >
                    {r.map((c, j) => (
                      <td key={j} className="py-2.5 px-4 num" style={{ color: theme.textFaint }}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button type="button" onClick={submit} className="ui-btn ui-btn-primary">
            Import {rows.length} transactions
          </button>
        </>
      )}

      {result && (
        <InlineNotice
          tone="positive"
          message={`Imported ${result.imported} of ${result.total} transactions`}
          onDismiss={() => setResult(null)}
        />
      )}
    </div>
  );
}
