import { useEffect, useRef, useState } from 'react';
import { Terminal, X } from 'lucide-react';
import { parseCurl } from '../lib/curl';
import { useStore } from '../store';

const EXAMPLE = `curl https://api.github.com/repos/anthropics/anthropic-sdk-python \\
  -H 'Accept: application/vnd.github+json'`;

export function CurlImportModal({ onClose }: { onClose: () => void }) {
  const openRequestData = useStore((s) => s.openRequestData);
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') submit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const submit = () => {
    const parsed = parseCurl(value);
    if (!parsed) {
      setError("That doesn't look like a cURL command with a URL. Check and try again.");
      return;
    }
    openRequestData(parsed.request, parsed.name);
    onClose();
  };

  return (
    <div
      className="cma-fade fixed inset-0 z-50 flex items-start justify-center bg-black/20 backdrop-blur-[2px] p-6 pt-[12vh]"
      onMouseDown={onClose}
    >
      <div
        className="cma-rise w-full max-w-[600px] rounded-2xl bg-bg border border-border shadow-pop overflow-hidden"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-5 h-14 border-b border-border">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-accent-tint text-text">
            <Terminal size={15} />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-[14px] font-semibold leading-tight">Import from cURL</div>
            <div className="text-[11px] text-muted leading-tight">
              Paste a command — we'll turn it into a request.
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-faint hover:text-text w-7 h-7 flex items-center justify-center rounded-lg hover:bg-panel2"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5">
          <textarea
            ref={ref}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
            }}
            spellCheck={false}
            placeholder={EXAMPLE}
            className="w-full h-44 rounded-xl bg-panel2 border border-border p-3.5 font-mono text-xs leading-relaxed outline-none focus:border-accent focus:shadow-focus transition-shadow placeholder:text-faint"
          />
          {error ? (
            <div className="mt-2.5 text-xs text-delete">{error}</div>
          ) : (
            <div className="mt-2.5 text-[11px] text-muted">
              Handles method, headers, query, body, basic auth and most flags.
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 h-16 border-t border-border bg-panel">
          <button
            onClick={onClose}
            className="h-9 px-4 rounded-lg text-xs font-medium text-text hover:bg-panel2 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={!value.trim()}
            className="h-9 px-4 rounded-lg bg-accent text-text text-xs font-semibold hover:bg-accent-hover disabled:opacity-40 disabled:hover:bg-accent transition-colors"
          >
            Create request
          </button>
        </div>
      </div>
    </div>
  );
}
