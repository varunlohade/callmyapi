import { Trash2 } from 'lucide-react';
import { KeyValue, newKeyValue } from '../types';

interface Props {
  rows: KeyValue[];
  onChange: (rows: KeyValue[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
}

export function KeyValueEditor({
  rows,
  onChange,
  keyPlaceholder = 'Key',
  valuePlaceholder = 'Value',
}: Props) {
  const ensureTrailing = (next: KeyValue[]): KeyValue[] => {
    if (next.length === 0 || next[next.length - 1].key || next[next.length - 1].value) {
      return [...next, newKeyValue()];
    }
    return next;
  };

  const update = (id: string, patch: Partial<KeyValue>) => {
    onChange(
      ensureTrailing(rows.map((r) => (r.id === id ? { ...r, ...patch } : r))),
    );
  };

  const remove = (id: string) => {
    const filtered = rows.filter((r) => r.id !== id);
    onChange(filtered.length === 0 ? [newKeyValue()] : filtered);
  };

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <div className="grid grid-cols-[36px_1fr_1fr_36px] bg-panel2 text-[11px] font-medium text-muted border-b border-border">
        <div className="px-2 py-2"></div>
        <div className="px-2.5 py-2 border-l border-border">Key</div>
        <div className="px-2.5 py-2 border-l border-border">Value</div>
        <div className="px-2 py-2 border-l border-border"></div>
      </div>
      {rows.map((row) => (
        <div
          key={row.id}
          className="grid grid-cols-[36px_1fr_1fr_36px] border-b border-border last:border-b-0"
        >
          <div className="flex items-center justify-center">
            <input
              type="checkbox"
              checked={row.enabled}
              onChange={(e) => update(row.id, { enabled: e.target.checked })}
              className="accent-accent w-3.5 h-3.5"
            />
          </div>
          <input
            value={row.key}
            onChange={(e) => update(row.id, { key: e.target.value })}
            placeholder={keyPlaceholder}
            className="bg-transparent px-2.5 py-2 border-l border-border outline-none focus:bg-accent-tint/50 text-xs font-mono transition-colors"
          />
          <input
            value={row.value}
            onChange={(e) => update(row.id, { value: e.target.value })}
            placeholder={valuePlaceholder}
            className="bg-transparent px-2.5 py-2 border-l border-border outline-none focus:bg-accent-tint/50 text-xs font-mono transition-colors"
          />
          <button
            onClick={() => remove(row.id)}
            className="border-l border-border text-faint hover:text-delete flex items-center justify-center transition-colors"
            title="Remove"
          >
            <Trash2 size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
