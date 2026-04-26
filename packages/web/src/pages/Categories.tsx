import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { Trash2, Merge, Pencil, Check, X } from 'lucide-react';

export default function Categories() {
  const { theme } = useTheme();
  const [categories, setCategories] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [color, setColor] = useState(0);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [merging, setMerging] = useState<string | null>(null);
  const [mergeTarget, setMergeTarget] = useState('');

  const reload = () => api.getCategories().then(setCategories);
  useEffect(() => { reload(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.createCategory({ name: name.trim(), color });
    setName(''); reload();
  };

  const saveRename = async (id: string) => {
    if (renameValue.trim()) await api.updateCategory(id, { name: renameValue.trim() });
    setRenaming(null); reload();
  };

  const saveColor = async (id: string, c: number) => {
    await api.updateCategory(id, { color: c }); reload();
  };

  const remove = async (id: string) => {
    try { await api.deleteCategory(id); reload(); }
    catch (e: any) { alert(e.message); }
  };

  const merge = async (id: string) => {
    if (!mergeTarget || mergeTarget === id) return;
    await api.mergeCategory(id, mergeTarget);
    setMerging(null); setMergeTarget(''); reload();
  };

  const sel = { background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14 };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Categories</h2>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
        {categories.map((c) => {
          const accent = theme.accent[c.color % theme.accent.length];
          return (
            <div key={c.id} className="rounded-xl p-3 flex items-center gap-2" style={{ background: theme.surface, border: `1px solid ${theme.border}`, borderLeft: `4px solid ${accent}` }}>
              <div className="flex-1 min-w-0">
                {renaming === c.id ? (
                  <div className="flex gap-1">
                    <input value={renameValue} onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && saveRename(c.id)}
                      style={{ ...sel, padding: '4px 8px', fontSize: 12, flex: 1 }} autoFocus />
                    <button onClick={() => saveRename(c.id)} style={{ color: theme.positive }}><Check size={14} /></button>
                    <button onClick={() => setRenaming(null)} style={{ color: theme.textFaint }}><X size={14} /></button>
                  </div>
                ) : (
                  <p className="text-sm font-medium truncate">{c.name}</p>
                )}
                {merging === c.id && (
                  <div className="flex gap-1 mt-1">
                    <select value={mergeTarget} onChange={(e) => setMergeTarget(e.target.value)} style={{ ...sel, padding: '4px 8px', fontSize: 11, flex: 1 }}>
                      <option value="">Merge into...</option>
                      {categories.filter((t) => t.id !== c.id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                    <button onClick={() => merge(c.id)} className="px-2 py-0.5 rounded text-xs" style={{ background: theme.primary, color: theme.bg }}>Go</button>
                    <button onClick={() => setMerging(null)} style={{ color: theme.textFaint }}><X size={12} /></button>
                  </div>
                )}
              </div>
              <div className="flex gap-1">
                {theme.accent.slice(0, 6).map((a, i) => (
                  <button key={i} onClick={() => saveColor(c.id, i)} className="w-4 h-4 rounded-full"
                    style={{ background: a, border: c.color === i ? `2px solid ${theme.text}` : '2px solid transparent' }} />
                ))}
              </div>
              <button onClick={() => { setRenaming(c.id); setRenameValue(c.name); }} style={{ color: theme.textFaint }}><Pencil size={12} /></button>
              <button onClick={() => setMerging(merging === c.id ? null : c.id)} style={{ color: theme.textFaint }}><Merge size={12} /></button>
              <button onClick={() => remove(c.id)} style={{ color: theme.textFaint }}><Trash2 size={12} /></button>
            </div>
          );
        })}
      </div>

      <form onSubmit={add} className="flex gap-2 items-end">
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="New category..."
          style={{ ...sel, flex: 1 }} />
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
