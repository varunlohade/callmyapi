import { Zap } from 'lucide-react';
import { TestState } from '../types';

interface StateDef {
  state: TestState;
  label: string;
  hint: string;
}

const GROUPS: { title: string; states: StateDef[] }[] = [
  {
    title: 'Lifecycle',
    states: [
      { state: 'idle', label: 'Idle', hint: 'Before any request fires' },
      { state: 'loading', label: 'Loading', hint: 'Skeletons / spinners' },
      { state: 'success', label: 'Success', hint: 'Happy path with data' },
      { state: 'empty', label: 'Empty', hint: '200 OK but no rows' },
    ],
  },
  {
    title: 'Stress',
    states: [
      {
        state: 'edge',
        label: 'Edge content',
        hint: 'Long text + huge list — does layout hold?',
      },
    ],
  },
  {
    title: 'Errors',
    states: [
      { state: 'error-network', label: 'Network error', hint: 'No response' },
      { state: 'http-401', label: '401 Unauthorized', hint: 'Sign-in needed' },
      { state: 'http-403', label: '403 Forbidden', hint: 'Access denied' },
      { state: 'http-404', label: '404 Not found', hint: 'Missing resource' },
      { state: 'http-429', label: '429 Rate limited', hint: 'Too many calls' },
      { state: 'http-500', label: '500 Server error', hint: 'Upstream broke' },
    ],
  },
];

export function StateSwitcher({
  active,
  onPick,
  onLive,
  liveEnabled,
  liveRunning,
}: {
  active: TestState;
  onPick: (s: TestState) => void;
  onLive: () => void;
  liveEnabled: boolean;
  liveRunning: boolean;
}) {
  return (
    <div className="w-60 flex-none border-l border-border bg-panel flex flex-col min-h-0">
      <div className="px-3.5 pt-3.5 pb-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
          States
        </div>
        <p className="mt-1 text-[11.5px] leading-snug text-faint">
          Force a state to check the design handles it — no need for the API to
          actually fail.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 pb-3">
        {/* Live — fires the real bound request */}
        <button
          onClick={onLive}
          disabled={!liveEnabled || liveRunning}
          title={
            liveEnabled
              ? 'Fire the bound request through the proxy and render the real response'
              : 'Bind a request first to enable Live'
          }
          className={`w-full mb-3 h-9 rounded-lg text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            active === 'live'
              ? 'bg-accent text-text'
              : 'bg-accent-tint text-text hover:bg-accent'
          } disabled:opacity-40 disabled:cursor-not-allowed`}
        >
          <Zap size={13} className={liveRunning ? 'animate-pulse' : ''} />
          {liveRunning ? 'Calling…' : 'Live request'}
        </button>

        {GROUPS.map((g) => (
          <div key={g.title} className="mb-3">
            <div className="px-1.5 mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-faint">
              {g.title}
            </div>
            <div className="space-y-0.5">
              {g.states.map((s) => {
                const on = active === s.state;
                return (
                  <button
                    key={s.state}
                    onClick={() => onPick(s.state)}
                    title={s.hint}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors ${
                      on ? 'bg-accent-tint' : 'hover:bg-panel2'
                    }`}
                  >
                    <div
                      className={`text-[12.5px] ${
                        on ? 'font-semibold text-text' : 'text-text'
                      }`}
                    >
                      {s.label}
                    </div>
                    <div className="text-[11px] text-faint leading-tight">
                      {s.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
