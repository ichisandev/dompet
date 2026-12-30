import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { ColorStampPicker, InlineNotice, PageHeader } from '../components/ui';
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
  const [error, setError] = useState<string | null>(null);

  const reload = () => api.getCategories().then(setCategories);
  useEffect(() => {
    reload();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.createCategory({ name: name.trim(), color });
    setName('');
    reload();
  };

  const saveRename = async (id: string) => {
    if (renameValue.trim()) await api.updateCategory(id, { name: renameValue.trim() });
    setRenaming(null);
    reload();
  };

  const saveColor = async (id: string, c: number) => {
    await api.updateCategory(id, { color: c });
    reload();
  };

  const remove = async (id: string) => {
    try {
      await api.deleteCategory(id);
      setError(null);
      reload();
    } catch (e: any) {
      setError(e.message || 'Could not delete category');
    }
  };

  const merge = async (id: string) => {
    if (!mergeTarget || mergeTarget === id) return;
    await api.mergeCategory(id, mergeTarget);
    setMerging(null);
    setMergeTarget('');
    reload();
  };

  const swatches = theme.accent.slice(0, 8);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        subtitle={`${categories.length} categor${categories.length === 1 ? 'y' : 'ies'}`}
      />

      {error && <InlineNotice tone="warn" message={error} onDismiss={() => setError(null)} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {categories.map((c) => (
          <div
            key={c.id}
            className="rounded-[10px] px-3.5 py-2.5 flex items-center gap-2.5"
            style={{ background: theme.surface, border: `1px solid ${theme.border}` }}
          >
            <ColorStampPicker
              colors={swatches}
              value={c.color}
              onChange={(i) => saveColor(c.id, i)}
              label={`Change color for ${c.name}`}
            />

            <div className="flex-1 min-w-0">
              {renaming === c.id ? (
                <div className="flex items-center gap-1.5">
                  <input
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && saveRename(c.id)}
                    className="ui-input flex-1"
                    style={{ height: 30, fontSize: 13 }}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => saveRename(c.id)}
                    className="ui-icon-btn"
                    aria-label="Save name"
                  >
                    <Check size={16} strokeWidth={1.5} style={{ color: theme.positive }} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenaming(null)}
                    className="ui-icon-btn"
                    aria-label="Cancel"
                  >
                    <X size={16} strokeWidth={1.5} />
                  </button>
                </div>
              ) : (
                <p className="text-sm font-medium truncate" style={{ color: theme.text }}>
                  {c.name}
                </p>
              )}

              {merging === c.id && (
                <div className="flex items-center gap-1.5 mt-2">
                  <select
                    value={mergeTarget}
                    onChange={(e) => setMergeTarget(e.target.value)}
                    className="ui-input flex-1"
                    style={{ height: 30, fontSize: 12 }}
                  >
                    <option value="">Merge into</option>
                    {categories
                      .filter((t) => t.id !== c.id)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => merge(c.id)}
                    className="ui-btn ui-btn-sm ui-btn-primary"
                    style={{ height: 30 }}
                  >
                    Merge
                  </button>
                  <button
                    type="button"
                    onClick={() => setMerging(null)}
                    className="ui-icon-btn"
                    aria-label="Cancel merge"
                  >
                    <X size={16} strokeWidth={1.5} />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setRenaming(c.id);
                  setRenameValue(c.name);
                }}
                className="ui-icon-btn"
                title="Rename"
              >
                <Pencil size={16} strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => setMerging(merging === c.id ? null : c.id)}
                className="ui-icon-btn"
                title="Merge category"
              >
                <Merge size={16} strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => remove(c.id)}
                className="ui-icon-btn"
                title="Delete category"
              >
                <Trash2 size={16} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={add} className="ui-card flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New category"
          className="ui-input flex-1 min-w-[200px]"
        />
        <div className="flex items-center gap-1.5">
          {swatches.map((a, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setColor(i)}
              className="w-4 h-4 rounded-[3px] cursor-pointer"
              aria-label={`Color ${i + 1}`}
              style={{
                background: a,
                outline: color === i ? `1.5px solid ${theme.text}` : 'none',
                outlineOffset: 1,
              }}
            />
          ))}
        </div>
        <button type="submit" className="ui-btn ui-btn-primary">
          Add category
        </button>
      </form>
    </div>
  );
}
