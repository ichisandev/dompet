import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { ColorStampPicker, PageHeader } from '../components/ui';
import { Trash2, Pencil, Check, X } from 'lucide-react';

export default function Labels() {
  const { theme } = useTheme();
  const [labels, setLabels] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [color, setColor] = useState(0);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const reload = () => api.getLabels().then(setLabels);
  useEffect(() => {
    reload();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.createLabel({ name: name.trim(), color });
    setName('');
    reload();
  };

  const saveRename = async (id: string) => {
    if (renameValue.trim()) await api.updateLabel(id, { name: renameValue.trim() });
    setRenaming(null);
    reload();
  };

  const saveColor = async (id: string, c: number) => {
    await api.updateLabel(id, { color: c });
    reload();
  };

  const swatches = theme.accent.slice(0, 8);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Labels"
        subtitle={`${labels.length} label${labels.length === 1 ? '' : 's'}`}
      />

      <div className="flex flex-wrap gap-2">
        {labels.map((l) => (
          <div
            key={l.id}
            className="rounded-[8px] px-3 py-2 flex items-center gap-2"
            style={{ background: theme.surface, border: `1px solid ${theme.border}` }}
          >
            <ColorStampPicker
              colors={swatches}
              value={l.color}
              onChange={(i) => saveColor(l.id, i)}
              label={`Change color for ${l.name}`}
            />

            {renaming === l.id ? (
              <div className="flex items-center gap-1">
                <input
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && saveRename(l.id)}
                  className="ui-input w-28"
                  style={{ height: 28, fontSize: 13 }}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => saveRename(l.id)}
                  className="ui-icon-btn"
                  aria-label="Save label"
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
              <span className="text-sm font-medium pr-1" style={{ color: theme.text }}>
                {l.name}
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                setRenaming(l.id);
                setRenameValue(l.name);
              }}
              className="ui-icon-btn"
              title="Rename"
            >
              <Pencil size={16} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => api.deleteLabel(l.id).then(reload)}
              className="ui-icon-btn"
              title="Delete"
            >
              <Trash2 size={16} strokeWidth={1.5} />
            </button>
          </div>
        ))}
        {labels.length === 0 && (
          <p className="text-sm" style={{ color: theme.textFaint }}>
            No labels yet
          </p>
        )}
      </div>

      <form onSubmit={add} className="ui-card flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New label"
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
          Add label
        </button>
      </form>
    </div>
  );
}
