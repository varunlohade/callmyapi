import { useState } from 'react';
import { Send, Copy, Save, Loader2, ChevronDown } from 'lucide-react';
import { RequestTab, HttpMethod } from '../types';
import { useStore } from '../store';
import { sendRequest } from '../lib/request';
import { toCurl, parseCurl, looksLikeCurl } from '../lib/curl';
import { KeyValueEditor } from './KeyValueEditor';
import { methodColor } from './methodColor';

const METHODS: HttpMethod[] = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'HEAD',
  'OPTIONS',
];

type TabName = 'params' | 'headers' | 'auth' | 'body';

export function RequestEditor({ tab }: { tab: RequestTab }) {
  const updateRequest = useStore((s) => s.updateRequest);
  const setLoading = useStore((s) => s.setLoading);
  const setResponse = useStore((s) => s.setResponse);
  const collections = useStore((s) => s.collections);
  const saveTabToCollection = useStore((s) => s.saveTabToCollection);
  const [section, setSection] = useState<TabName>('params');

  const send = async () => {
    setLoading(tab.id, true);
    setResponse(tab.id, null);
    const res = await sendRequest(tab.request);
    setResponse(tab.id, res);
  };

  const copyCurl = async () => {
    const curl = toCurl(tab.request);
    try {
      await navigator.clipboard.writeText(curl);
      alert('cURL copied to clipboard');
    } catch {
      prompt('Copy cURL:', curl);
    }
  };

  const save = () => {
    if (collections.length === 0) {
      alert('Create a collection first.');
      return;
    }
    if (collections.length === 1) {
      saveTabToCollection(tab.id, collections[0].id);
      return;
    }
    const opts = collections.map((c, i) => `${i + 1}. ${c.name}`).join('\n');
    const choice = prompt(`Save to which collection?\n${opts}`, '1');
    const idx = Number(choice) - 1;
    if (collections[idx]) saveTabToCollection(tab.id, collections[idx].id);
  };

  // If a cURL command is pasted into the URL bar, expand it into the request.
  const handleUrlPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (!looksLikeCurl(text)) return;
    const parsed = parseCurl(text);
    if (!parsed) return;
    e.preventDefault();
    updateRequest(tab.id, parsed.request);
  };

  return (
    <div className="border-b border-border bg-bg">
      <div className="p-3 flex items-center gap-2">
        <div className="relative">
          <select
            value={tab.request.method}
            onChange={(e) =>
              updateRequest(tab.id, { method: e.target.value as HttpMethod })
            }
            className="appearance-none bg-panel2 border border-border rounded-lg h-9 pl-3 pr-7 text-xs font-bold outline-none cursor-pointer hover:bg-border/50 focus:border-accent focus:shadow-focus transition-shadow"
            style={{ color: methodColor(tab.request.method) }}
          >
            {METHODS.map((m) => (
              <option key={m} value={m} style={{ color: methodColor(m) }}>
                {m}
              </option>
            ))}
          </select>
          <ChevronDown
            size={13}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
          />
        </div>
        <input
          value={tab.request.url}
          onChange={(e) => updateRequest(tab.id, { url: e.target.value })}
          onPaste={handleUrlPaste}
          placeholder="https://api.example.com/users  —  or paste a cURL command"
          className="flex-1 h-9 bg-panel2 border border-border rounded-lg px-3 text-xs outline-none focus:border-accent focus:shadow-focus transition-shadow font-mono"
          onKeyDown={(e) => {
            if (e.key === 'Enter') send();
          }}
        />
        <button
          onClick={send}
          disabled={tab.loading || !tab.request.url}
          className="h-9 px-4 rounded-lg bg-accent text-text font-semibold text-xs flex items-center gap-1.5 disabled:opacity-40 hover:bg-accent-hover transition-colors"
        >
          {tab.loading ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Send size={14} />
          )}
          Send
        </button>
        <button
          onClick={save}
          className="h-9 w-9 rounded-lg bg-bg border border-border text-muted hover:text-text flex items-center justify-center hover:bg-panel2 transition-colors"
          title="Save to collection"
        >
          <Save size={15} />
        </button>
        <button
          onClick={copyCurl}
          className="h-9 px-3 rounded-lg bg-bg border border-border text-xs font-medium text-muted hover:text-text flex items-center gap-1.5 hover:bg-panel2 transition-colors"
          title="Copy as cURL"
        >
          <Copy size={14} />
          cURL
        </button>
      </div>

      <div className="px-3 flex items-center gap-0.5 border-b border-border text-xs">
        {(['params', 'headers', 'auth', 'body'] as TabName[]).map((s) => {
          const dot =
            (s === 'body' && tab.request.body.mode !== 'none') ||
            (s === 'auth' && tab.request.auth.type !== 'none');
          return (
            <button
              key={s}
              onClick={() => setSection(s)}
              className={`relative h-9 px-3 capitalize font-medium transition-colors ${
                section === s ? 'text-text' : 'text-muted hover:text-text'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {s === 'params' ? 'Query' : s}
                {dot && (
                  <span className="block w-1.5 h-1.5 rounded-full bg-accent" />
                )}
              </span>
              {section === s && (
                <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-accent" />
              )}
            </button>
          );
        })}
      </div>

      <div className="p-3 min-h-[180px]">
        {section === 'params' && (
          <KeyValueEditor
            rows={tab.request.params}
            onChange={(rows) => updateRequest(tab.id, { params: rows })}
          />
        )}
        {section === 'headers' && (
          <KeyValueEditor
            rows={tab.request.headers}
            onChange={(rows) => updateRequest(tab.id, { headers: rows })}
          />
        )}
        {section === 'auth' && <AuthEditor tab={tab} />}
        {section === 'body' && <BodyEditor tab={tab} />}
      </div>
    </div>
  );
}

function AuthEditor({ tab }: { tab: RequestTab }) {
  const updateRequest = useStore((s) => s.updateRequest);
  const auth = tab.request.auth;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <label className="text-xs text-muted w-20">Type</label>
        <select
          value={auth.type}
          onChange={(e) =>
            updateRequest(tab.id, {
              auth: { ...auth, type: e.target.value as typeof auth.type },
            })
          }
          className="bg-panel2 border border-border rounded-lg h-8 px-2.5 text-xs outline-none cursor-pointer focus:border-accent focus:shadow-focus transition-shadow"
        >
          <option value="none">No Auth</option>
          <option value="bearer">Bearer Token</option>
          <option value="basic">Basic Auth</option>
          <option value="apikey">API Key</option>
        </select>
      </div>

      {auth.type === 'bearer' && (
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted w-20">Token</label>
          <input
            value={auth.bearer.token}
            onChange={(e) =>
              updateRequest(tab.id, {
                auth: { ...auth, bearer: { token: e.target.value } },
              })
            }
            placeholder="eyJhbGciOiJIUzI1NiIs..."
            className="flex-1 bg-panel2 border border-border rounded-lg h-8 px-2.5 text-xs outline-none focus:border-accent focus:shadow-focus transition-shadow font-mono"
          />
        </div>
      )}

      {auth.type === 'basic' && (
        <>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted w-20">Username</label>
            <input
              value={auth.basic.username}
              onChange={(e) =>
                updateRequest(tab.id, {
                  auth: {
                    ...auth,
                    basic: { ...auth.basic, username: e.target.value },
                  },
                })
              }
              className="flex-1 bg-panel2 border border-border rounded-lg h-8 px-2.5 text-xs outline-none focus:border-accent focus:shadow-focus transition-shadow"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted w-20">Password</label>
            <input
              type="password"
              value={auth.basic.password}
              onChange={(e) =>
                updateRequest(tab.id, {
                  auth: {
                    ...auth,
                    basic: { ...auth.basic, password: e.target.value },
                  },
                })
              }
              className="flex-1 bg-panel2 border border-border rounded-lg h-8 px-2.5 text-xs outline-none focus:border-accent focus:shadow-focus transition-shadow"
            />
          </div>
        </>
      )}

      {auth.type === 'apikey' && (
        <>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted w-20">Key</label>
            <input
              value={auth.apikey.key}
              onChange={(e) =>
                updateRequest(tab.id, {
                  auth: {
                    ...auth,
                    apikey: { ...auth.apikey, key: e.target.value },
                  },
                })
              }
              placeholder="X-API-Key"
              className="flex-1 bg-panel2 border border-border rounded-lg h-8 px-2.5 text-xs outline-none focus:border-accent focus:shadow-focus transition-shadow"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted w-20">Value</label>
            <input
              value={auth.apikey.value}
              onChange={(e) =>
                updateRequest(tab.id, {
                  auth: {
                    ...auth,
                    apikey: { ...auth.apikey, value: e.target.value },
                  },
                })
              }
              className="flex-1 bg-panel2 border border-border rounded-lg h-8 px-2.5 text-xs outline-none focus:border-accent focus:shadow-focus transition-shadow font-mono"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted w-20">Add to</label>
            <select
              value={auth.apikey.in}
              onChange={(e) =>
                updateRequest(tab.id, {
                  auth: {
                    ...auth,
                    apikey: {
                      ...auth.apikey,
                      in: e.target.value as 'header' | 'query',
                    },
                  },
                })
              }
              className="bg-panel2 border border-border rounded-lg h-8 px-2.5 text-xs outline-none cursor-pointer focus:border-accent focus:shadow-focus transition-shadow"
            >
              <option value="header">Header</option>
              <option value="query">Query Params</option>
            </select>
          </div>
        </>
      )}
    </div>
  );
}

function BodyEditor({ tab }: { tab: RequestTab }) {
  const updateRequest = useStore((s) => s.updateRequest);
  const body = tab.request.body;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-xs">
        {(['none', 'raw', 'x-www-form-urlencoded', 'form-data'] as const).map(
          (m) => (
            <label key={m} className="flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                checked={body.mode === m}
                onChange={() =>
                  updateRequest(tab.id, { body: { ...body, mode: m } })
                }
                className="accent-accent"
              />
              {m === 'none' ? 'none' : m === 'raw' ? 'raw' : m}
            </label>
          ),
        )}
        {body.mode === 'raw' && (
          <select
            value={body.rawType}
            onChange={(e) =>
              updateRequest(tab.id, {
                body: {
                  ...body,
                  rawType: e.target.value as typeof body.rawType,
                },
              })
            }
            className="ml-auto bg-panel2 border border-border rounded-lg h-7 px-2.5 text-xs outline-none cursor-pointer focus:border-accent focus:shadow-focus transition-shadow"
          >
            <option value="json">JSON</option>
            <option value="text">Text</option>
            <option value="xml">XML</option>
            <option value="html">HTML</option>
          </select>
        )}
      </div>

      {body.mode === 'raw' && (
        <textarea
          value={body.raw}
          onChange={(e) =>
            updateRequest(tab.id, { body: { ...body, raw: e.target.value } })
          }
          spellCheck={false}
          className="w-full h-48 bg-panel2 border border-border rounded-xl p-3 font-mono text-xs leading-relaxed outline-none focus:border-accent focus:shadow-focus transition-shadow"
          placeholder={
            body.rawType === 'json' ? '{\n  "key": "value"\n}' : ''
          }
        />
      )}

      {body.mode === 'form-data' && (
        <KeyValueEditor
          rows={body.formData}
          onChange={(rows) =>
            updateRequest(tab.id, { body: { ...body, formData: rows } })
          }
        />
      )}

      {body.mode === 'x-www-form-urlencoded' && (
        <KeyValueEditor
          rows={body.urlEncoded}
          onChange={(rows) =>
            updateRequest(tab.id, { body: { ...body, urlEncoded: rows } })
          }
        />
      )}

      {body.mode === 'none' && (
        <div className="text-xs text-muted py-8 text-center">
          This request does not have a body.
        </div>
      )}
    </div>
  );
}
