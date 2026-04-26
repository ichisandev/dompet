import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { Trash2, Pencil, Check, X } from 'lucide-react';

export default function Labels() {
  const { theme } = useTheme();
  const [labels, setLabels] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [color, setColor] = useState(0);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const reload = () => api.getLabels().then(setLabels);
  useEffect(() => { reload(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.createLabel({ name: name.trim(), color });
    setName(''); reload();
  };

  const saveRename = async (id: string) => {
    if (renameValue.trim()) await api.updateLabel(id, { name: renameValue.trim() });
    setRenaming(null); reload();
  };

  const saveColor = async (id: string, c: number) => {
    await api.updateLabel(id, { color: c }); reload();
  };

  const sel = { background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14 };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Labels</h2>

      <div className="flex flex-wrap gap-2">
        {labels.map((l) => {
          const accent = theme.accent[l.color % theme.accent.length];
          return (
            <div key={l.id} className="rounded-lg px-3 py-2 flex items-center gap-2" style={{ background: `${accent}20`, border: `1px solid ${accent}40` }}>
              {renaming === l.id ? (
                <div className="flex gap-1">
                  <input value={renameValue} onChange={(e) => setRenameValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && saveRename(l.id)}
                    style={{ ...sel, padding: '2px 6px', fontSize: 12, width: 100 }} autoFocus />
                  <button onClick={() => saveRename(l.id)} style={{ color: theme.positive }}><Check size={12} /></button>
                  <button onClick={() => setRenaming(null)} style={{ color: theme.textFaint }}><X size={12} /></button>
                </div>
              ) : (
                <span className="text-sm font-medium" style={{ color: accent }}>{l.name}</span>
              )}
              <div className="flex gap-0.5">
                {theme.accent.slice(0, 6).map((a, i) => (
                  <button key={i} onClick={() => saveColor(l.id, i)} className="w-3 h-3 rounded-full"
                    style={{ background: a, border: l.color === i ? `1.5px solid ${theme.text}` : '1.5px solid transparent' }} />
                ))}
              </div>
              <button onClick={() => { setRenaming(l.id); setRenameValue(l.name); }} style={{ color: theme.textFaint }}><Pencil size={11} /></button>
              <button onClick={() => api.deleteLabel(l.id).then(reload)} style={{ color: theme.textFaint }}><Trash2 size={11} /></button>
            </div>
          );
        })}
      </div>

      <form onSubmit={add} className="flex gap-2 items-center">
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="New label..." style={{ ...sel, flex: 1 }} />
        <div className="flex gap-1">
          {theme.accent.slice(0, 6).map((a, i) => (
            <button key={i} type="button" onClick={() => setColor(i)} className="w-6 h-6 rounded-full"
              style={{ background: a, border: color === i ? `2px solid ${theme.text}` : '2px solid transparent' }} />
          ))}
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: theme.primary, color: theme.bg }}>Add</button>
      </form>
    </div>
  );
}
