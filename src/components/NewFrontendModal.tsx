import { useEffect, useRef, useState } from 'react';
import { Figma, X } from 'lucide-react';
import { useStore } from '../store';

// A minimal contract-compliant stub. Useful as a starting point, and as a
// reference for what a Figma-generated frontend needs to implement.
const STARTER = /* html */ `<!doctype html>
<html><head><meta charset="utf-8" />
<style>
  body { margin:0; font:14px -apple-system,system-ui,sans-serif; color:#1d1d1f; }
  #root { padding:24px; }
</style></head>
<body>
  <div id="root"></div>
<script>
  var root = document.getElementById('root');
  // Own your sample data per state; render the right UI for each.
  function render(state, payload) {
    if (state === 'loading') return void (root.textContent = 'Loading…');
    if (state === 'success') return void (root.textContent = 'Success — your data UI here');
    if (state === 'empty')   return void (root.textContent = 'Nothing here yet');
    if (state === 'edge')    return void (root.textContent = 'Edge content — long text / big list');
    if (state === 'error-network') return void (root.textContent = 'Network error');
    if (state.indexOf('http-') === 0) return void (root.textContent = state.replace('http-','') + ' error');
    if (state === 'live') {
      var p = payload || {};
      if (!p.ok) return void (root.textContent = 'Network error');
      if ((p.status||0) >= 400) return void (root.textContent = p.status + ' error');
      return void (root.textContent = 'Live: ' + (p.body || '').slice(0, 200));
    }
    root.textContent = 'Pick a state on the right →';
  }
  window.addEventListener('message', function (e) {
    if (!e.data || e.data.source !== 'callmyapi') return;
    render(e.data.state, e.data.payload);
  });
  render('idle');
  parent.postMessage({ source: 'callmyapi-frontend', kind: 'ready' }, '*');
</script>
</body></html>`;

export function NewFrontendModal({ onClose }: { onClose: () => void }) {
  const addFrontend = useStore((s) => s.addFrontend);
  const [name, setName] = useState('');
  const [figmaUrl, setFigmaUrl] = useState('');
  const [html, setHtml] = useState('');
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    nameRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = () => {
    if (!html.trim()) {
      setError('Paste the frontend HTML, or use the starter template below.');
      return;
    }
    const fallbackName = figmaUrl.trim()
      ? 'Figma frontend'
      : 'Untitled frontend';
    addFrontend({
      name: name.trim() || fallbackName,
      figmaUrl: figmaUrl.trim() || undefined,
      html,
    });
    onClose();
  };

  return (
    <div
      className="cma-fade fixed inset-0 z-50 flex items-start justify-center bg-black/20 backdrop-blur-[2px] p-6 pt-[8vh]"
      onMouseDown={onClose}
    >
      <div
        className="cma-rise w-full max-w-[640px] rounded-2xl bg-bg border border-border shadow-pop overflow-hidden"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-5 h-14 border-b border-border">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-accent-tint text-text">
            <Figma size={15} />
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-[14px] font-semibold leading-tight">
              Add a frontend to test
            </div>
            <div className="text-[11px] text-muted leading-tight">
              Generate it from a Figma design with Claude, then paste it here.
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-faint hover:text-text w-7 h-7 flex items-center justify-center rounded-lg hover:bg-panel2"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[64vh] overflow-y-auto">
          <div className="rounded-xl bg-accent-tint/60 border border-border p-3 text-[11.5px] leading-relaxed text-muted">
            <b className="text-text">How to get the HTML:</b> paste your Figma
            link below, then ask Claude (in your editor) to{' '}
            <i>“build this Figma design as a callmyapi frontend”</i>. Claude
            reads the design over the Figma MCP and writes a self-contained HTML
            file following the harness contract — paste that result here. The
            harness then drives every state into it.
          </div>

          <div className="flex gap-3">
            <label className="flex-1 block">
              <span className="text-[11px] font-medium text-muted">Name</span>
              <input
                ref={nameRef}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Checkout screen"
                className="mt-1 w-full h-9 rounded-lg bg-panel2 border border-border px-3 text-[13px] outline-none focus:border-accent focus:shadow-focus transition-shadow placeholder:text-faint"
              />
            </label>
            <label className="flex-1 block">
              <span className="text-[11px] font-medium text-muted">
                Figma URL <span className="text-faint">(optional)</span>
              </span>
              <input
                value={figmaUrl}
                onChange={(e) => setFigmaUrl(e.target.value)}
                placeholder="https://figma.com/design/…"
                className="mt-1 w-full h-9 rounded-lg bg-panel2 border border-border px-3 text-[13px] outline-none focus:border-accent focus:shadow-focus transition-shadow placeholder:text-faint"
              />
            </label>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-medium text-muted">
                Frontend HTML
              </span>
              <button
                onClick={() => {
                  setHtml(STARTER);
                  if (error) setError(null);
                }}
                className="text-[11px] font-medium text-text hover:underline"
              >
                Use starter template
              </button>
            </div>
            <textarea
              value={html}
              onChange={(e) => {
                setHtml(e.target.value);
                if (error) setError(null);
              }}
              spellCheck={false}
              placeholder="Paste a self-contained HTML document that implements render(state, payload)…"
              className="w-full h-52 rounded-xl bg-panel2 border border-border p-3.5 font-mono text-[11px] leading-relaxed outline-none focus:border-accent focus:shadow-focus transition-shadow placeholder:text-faint"
            />
            {error && <div className="mt-2 text-xs text-delete">{error}</div>}
          </div>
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
            className="h-9 px-4 rounded-lg bg-accent text-text text-xs font-semibold hover:bg-accent-hover transition-colors"
          >
            Add frontend
          </button>
        </div>
      </div>
    </div>
  );
}
