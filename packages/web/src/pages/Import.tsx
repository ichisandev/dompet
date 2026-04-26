import { useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { Upload } from 'lucide-react';

const FIELDS = ['date', 'amount', 'type', 'note', 'accountName', 'categoryName', 'payee'];

export default function Import() {
  const { theme } = useTheme();
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<string, number>>({});
  const [result, setResult] = useState<{ imported: number; total: number } | null>(null);

  const parseCSV = (text: string) => {
    const lines = text.split('\n').filter(l => l.trim());
    const parse = (line: string) => {
      const result: string[] = [];
      let current = '', inQuotes = false;
      for (const ch of line) {
        if (ch === '"') { inQuotes = !inQuotes; }
        else if (ch === ',' && !inQuotes) { result.push(current.trim()); current = ''; }
        else { current += ch; }
      }
      result.push(current.trim());
      return result;
    };
    setHeaders(parse(lines[0]));
    setRows(lines.slice(1).map(parse));
    // Auto-map by header name
    const h = parse(lines[0]).map(s => s.toLowerCase());
    const auto: Record<string, number> = {};
    FIELDS.forEach(f => {
      const idx = h.findIndex(col => col.includes(f.toLowerCase().replace('name', '')));
      if (idx >= 0) auto[f] = idx;
    });
    setMapping(auto);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => parseCSV(reader.result as string);
    reader.readAsText(file);
  };

  const submit = async () => {
    if (!mapping.date || mapping.amount === undefined || !mapping.accountName || !mapping.categoryName) {
      alert('Map at least: date, amount, account, category');
      return;
    }
    const r = await api.importTransactions({ rows, mapping });
    setResult(r);
  };

  const sel = { background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 6, padding: '6px 10px', fontSize: 13 };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Import CSV</h2>

      <div className="rounded-xl p-6" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
        <label className="flex items-center gap-3 cursor-pointer">
          <Upload size={20} style={{ color: theme.primary }} />
          <span style={{ color: theme.textMuted }}>Choose CSV file...</span>
          <input type="file" accept=".csv" onChange={handleFile} className="hidden" />
        </label>
      </div>

      {headers.length > 0 && (
        <>
          <div className="rounded-xl p-4 space-y-3" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
            <p className="font-semibold text-sm" style={{ color: theme.textMuted }}>Map columns ({rows.length} rows detected)</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {FIELDS.map(f => (
                <label key={f} className="space-y-1">
                  <span className="text-xs capitalize" style={{ color: theme.textFaint }}>{f}</span>
                  <select value={mapping[f] ?? ''} onChange={e => setMapping({ ...mapping, [f]: parseInt(e.target.value) })} style={sel}>
                    <option value="">—</option>
                    {headers.map((h, i) => <option key={i} value={i}>{h}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-xl overflow-hidden" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
            <p className="p-3 text-xs" style={{ color: theme.textFaint }}>Preview (first 5 rows)</p>
            <table className="w-full text-xs">
              <thead><tr>{headers.map((h, i) => <th key={i} className="p-2 text-left" style={{ color: theme.textMuted }}>{h}</th>)}</tr></thead>
              <tbody>{rows.slice(0, 5).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="p-2" style={{ color: theme.textFaint }}>{c}</td>)}</tr>)}</tbody>
            </table>
          </div>

          <button onClick={submit} className="px-6 py-2 rounded-lg text-sm font-semibold" style={{ background: theme.primary, color: theme.bg }}>
            Import {rows.length} Transactions
          </button>
        </>
      )}

      {result && (
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <p style={{ color: theme.positive }}>✓ Imported {result.imported} of {result.total} transactions</p>
        </div>
      )}
    </div>
  );
}
