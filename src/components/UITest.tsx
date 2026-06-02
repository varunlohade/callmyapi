import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Monitor, Plus, Smartphone, Tablet, Trash2 } from 'lucide-react';
import { useStore } from '../store';
import { StateSwitcher } from './StateSwitcher';
import { NewFrontendModal } from './NewFrontendModal';
import { sendRequest } from '../lib/request';
import { Collection, CollectionItem, HarnessMessage, TestState } from '../types';

type Viewport = 'mobile' | 'tablet' | 'desktop';
const VIEWPORTS: Record<Viewport, { w: number; label: string; Icon: typeof Monitor }> = {
  mobile: { w: 390, label: 'Mobile', Icon: Smartphone },
  tablet: { w: 768, label: 'Tablet', Icon: Tablet },
  desktop: { w: 1100, label: 'Desktop', Icon: Monitor },
};

// Flatten every request across all collections, for the bind dropdown.
function flattenRequests(collections: Collection[]) {
  const out: { id: string; label: string }[] = [];
  const walk = (items: CollectionItem[], prefix: string) => {
    for (const item of items) {
      if (item.type === 'request') out.push({ id: item.id, label: prefix + item.name });
      else walk(item.items, prefix + item.name + ' / ');
    }
  };
  for (const c of collections) walk(c.items, c.name + ' / ');
  return out;
}

export function UITest() {
  const frontends = useStore((s) => s.frontends);
  const activeFrontendId = useStore((s) => s.activeFrontendId);
  const setActiveFrontend = useStore((s) => s.setActiveFrontend);
  const updateFrontend = useStore((s) => s.updateFrontend);
  const deleteFrontend = useStore((s) => s.deleteFrontend);
  const collections = useStore((s) => s.collections);
  const findRequestById = useStore((s) => s.findRequestById);

  const [modalOpen, setModalOpen] = useState(false);
  const [state, setState] = useState<TestState>('idle');
  const [liveRunning, setLiveRunning] = useState(false);
  const [viewport, setViewport] = useState<Viewport>('desktop');

  const frontend = frontends.find((f) => f.id === activeFrontendId) ?? null;
  const requestOptions = useMemo(() => flattenRequests(collections), [collections]);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  // Keep the latest state/payload so we can re-push when the iframe (re)loads.
  const latest = useRef<HarnessMessage>({ source: 'callmyapi', state: 'idle' });

  const post = useCallback((msg: HarnessMessage) => {
    latest.current = msg;
    iframeRef.current?.contentWindow?.postMessage(msg, '*');
  }, []);

  // Fire the bound request through the proxy and render the real response.
  const runLive = useCallback(async () => {
    if (!frontend?.boundRequestId) return;
    const item = findRequestById(frontend.boundRequestId);
    if (!item) return;
    setState('live');
    setLiveRunning(true);
    post({ source: 'callmyapi', state: 'loading' });
    const res = await sendRequest(item.request);
    post({
      source: 'callmyapi',
      state: 'live',
      payload: {
        ok: res.ok,
        status: res.status,
        statusText: res.statusText,
        body: res.body,
        error: res.error,
        time: res.time,
      },
    });
    setLiveRunning(false);
  }, [frontend, findRequestById, post]);

  const pickState = useCallback(
    (s: TestState) => {
      setState(s);
      post({ source: 'callmyapi', state: s });
    },
    [post],
  );

  // Push the current state whenever it changes (iframe already loaded).
  useEffect(() => {
    if (state !== 'live') post({ source: 'callmyapi', state });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, activeFrontendId]);

  // Listen for the frontend's lifecycle messages.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      const d = e.data;
      if (!d || d.source !== 'callmyapi-frontend') return;
      if (d.kind === 'ready') {
        // Re-push whatever we last commanded once the frontend boots.
        iframeRef.current?.contentWindow?.postMessage(latest.current, '*');
      } else if (d.kind === 'retry') {
        if (latest.current.state === 'live') runLive();
        else post(latest.current);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [runLive, post]);

  if (!frontend) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center max-w-sm px-6">
          <h2 className="text-[17px] font-semibold tracking-tight">
            No frontend yet
          </h2>
          <p className="mt-1.5 text-[13px] text-muted leading-relaxed">
            Add a frontend built from a Figma design, then drive it through
            every state to see if the design holds up.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="mt-5 h-9 px-4 rounded-lg bg-accent text-text text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-accent-hover transition-colors"
          >
            <Plus size={15} />
            Add frontend
          </button>
        </div>
        {modalOpen && <NewFrontendModal onClose={() => setModalOpen(false)} />}
      </div>
    );
  }

  const { w } = VIEWPORTS[viewport];

  return (
    <div className="flex-1 flex min-h-0">
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="h-12 px-3 flex items-center gap-2 border-b border-border bg-panel">
          <select
            value={frontend.id}
            onChange={(e) => setActiveFrontend(e.target.value)}
            className="h-8 max-w-[200px] rounded-lg bg-panel2 border border-border px-2.5 text-[12.5px] font-medium outline-none focus:border-accent"
          >
            {frontends.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => setModalOpen(true)}
            className="h-8 px-2.5 rounded-lg bg-panel2 border border-border text-[12px] font-medium flex items-center gap-1.5 hover:bg-bg transition-colors"
            title="Add a frontend"
          >
            <Plus size={14} />
            New
          </button>

          <div className="w-px h-5 bg-border mx-1" />

          {/* Bind a request for the Live state */}
          <span className="text-[11px] text-muted">Live calls:</span>
          <select
            value={frontend.boundRequestId ?? ''}
            onChange={(e) =>
              updateFrontend(frontend.id, {
                boundRequestId: e.target.value || undefined,
              })
            }
            className="h-8 max-w-[220px] rounded-lg bg-panel2 border border-border px-2.5 text-[12px] outline-none focus:border-accent"
          >
            <option value="">— bind a saved request —</option>
            {requestOptions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>

          <div className="flex-1" />

          {/* Viewport */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-panel2 border border-border">
            {(Object.keys(VIEWPORTS) as Viewport[]).map((v) => {
              const { Icon, label } = VIEWPORTS[v];
              return (
                <button
                  key={v}
                  onClick={() => setViewport(v)}
                  title={label}
                  className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors ${
                    viewport === v ? 'bg-bg shadow-sm text-text' : 'text-muted hover:text-text'
                  }`}
                >
                  <Icon size={14} />
                </button>
              );
            })}
          </div>

          {frontend.id !== 'sample-products' && (
            <button
              onClick={() => deleteFrontend(frontend.id)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-faint hover:text-delete hover:bg-panel2 transition-colors"
              title="Delete frontend"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        {/* Preview canvas */}
        <div className="flex-1 min-h-0 overflow-auto bg-panel2/40 p-6 flex justify-center">
          <div
            className="bg-bg rounded-2xl border border-border shadow-card overflow-hidden transition-all"
            style={{ width: w, maxWidth: '100%', height: 'fit-content', minHeight: '100%' }}
          >
            <iframe
              ref={iframeRef}
              title="frontend-under-test"
              srcDoc={frontend.html}
              sandbox="allow-scripts"
              className="w-full block bg-bg"
              style={{ height: '100%', minHeight: 560, border: 0 }}
            />
          </div>
        </div>
      </div>

      <StateSwitcher
        active={state}
        onPick={pickState}
        onLive={runLive}
        liveEnabled={!!frontend.boundRequestId}
        liveRunning={liveRunning}
      />

      {modalOpen && <NewFrontendModal onClose={() => setModalOpen(false)} />}
    </div>
  );
}
