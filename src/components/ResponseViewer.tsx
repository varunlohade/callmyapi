import { useMemo, useState } from 'react';
import { RequestTab } from '../types';

const fmtSize = (n: number | undefined): string => {
  if (!n && n !== 0) return '–';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
};

const statusColor = (status: number | undefined): string => {
  if (!status) return '#86868b';
  if (status < 300) return '#1a7f37';
  if (status < 400) return '#0a66c2';
  if (status < 500) return '#bf6a02';
  return '#c9252c';
};

export function ResponseViewer({ tab }: { tab: RequestTab }) {
  const [section, setSection] = useState<'body' | 'headers'>('body');
  const res = tab.response;

  const prettyBody = useMemo(() => {
    if (!res?.body) return '';
    const ct = res.headers?.find(
      (h) => h.key.toLowerCase() === 'content-type',
    )?.value;
    if (ct?.includes('json')) {
      try {
        return JSON.stringify(JSON.parse(res.body), null, 2);
      } catch {
        return res.body;
      }
    }
    return res.body;
  }, [res]);

  if (tab.loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted text-sm bg-bg">
        Sending request…
      </div>
    );
  }

  if (!res) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center bg-bg px-6">
        <p className="text-sm text-muted">
          Press <span className="font-semibold text-text">Send</span> to see the
          response here.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-bg">
      <div className="px-3 h-10 flex items-center justify-between border-b border-border gap-3">
        <div className="flex items-center gap-0.5 text-xs">
          {(['body', 'headers'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSection(s)}
              className={`relative h-10 px-3 capitalize font-medium transition-colors ${
                section === s ? 'text-text' : 'text-muted hover:text-text'
              }`}
            >
              {s}
              {s === 'headers' && res.headers && (
                <span className="ml-1 text-faint">({res.headers.length})</span>
              )}
              {section === s && (
                <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-accent" />
              )}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3.5 text-xs whitespace-nowrap">
          {res.ok === false && res.error ? (
            <span className="text-delete font-medium truncate max-w-[280px]">
              {res.error}
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1.5 font-semibold px-2 h-6 rounded-md"
              style={{
                color: statusColor(res.status),
                backgroundColor: `${statusColor(res.status)}14`,
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: statusColor(res.status) }}
              />
              {res.status} {res.statusText}
            </span>
          )}
          <span className="text-muted">
            {res.time}
            <span className="text-faint"> ms</span>
          </span>
          <span className="text-muted">{fmtSize(res.size)}</span>
        </div>
      </div>

      <div className="flex-1 overflow-auto min-h-0">
        {section === 'body' && (
          <pre className="p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
            {prettyBody || (
              <span className="text-faint">(empty response body)</span>
            )}
          </pre>
        )}
        {section === 'headers' && (
          <div className="p-4 text-xs">
            {res.headers && res.headers.length > 0 ? (
              <table className="w-full">
                <tbody>
                  {res.headers.map((h, i) => (
                    <tr key={i} className="border-b border-border last:border-b-0">
                      <td className="py-2 pr-4 font-mono text-muted align-top w-1/3">
                        {h.key}
                      </td>
                      <td className="py-2 font-mono break-all">{h.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <span className="text-faint">(no headers)</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
