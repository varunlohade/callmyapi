import { RequestData, ResponseData } from '../types';

// Resolve a RequestData into the wire-level pieces (final URL, headers, body)
// that get sent to the proxy server.
export interface PreparedRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string | undefined;
}

const enabled = <T extends { enabled: boolean }>(arr: T[]) =>
  arr.filter((x) => x.enabled);

export const prepareRequest = (req: RequestData): PreparedRequest => {
  const headers: Record<string, string> = {};
  for (const h of enabled(req.headers)) {
    if (h.key) headers[h.key] = h.value;
  }

  // Auth → headers / query
  const extraQuery: { key: string; value: string }[] = [];
  if (req.auth.type === 'bearer' && req.auth.bearer.token) {
    headers['Authorization'] = `Bearer ${req.auth.bearer.token}`;
  } else if (req.auth.type === 'basic') {
    const u = req.auth.basic.username;
    const p = req.auth.basic.password;
    if (u || p) {
      const encoded =
        typeof btoa !== 'undefined'
          ? btoa(`${u}:${p}`)
          : Buffer.from(`${u}:${p}`).toString('base64');
      headers['Authorization'] = `Basic ${encoded}`;
    }
  } else if (req.auth.type === 'apikey') {
    const { key, value, in: where } = req.auth.apikey;
    if (key) {
      if (where === 'header') headers[key] = value;
      else extraQuery.push({ key, value });
    }
  }

  // URL + params
  let url = req.url.trim();
  const params = enabled(req.params).filter((p) => p.key);
  const queryPairs = [
    ...params.map((p) => [p.key, p.value] as const),
    ...extraQuery.map((p) => [p.key, p.value] as const),
  ];
  if (queryPairs.length > 0) {
    const usp = new URLSearchParams();
    for (const [k, v] of queryPairs) usp.append(k, v);
    url += (url.includes('?') ? '&' : '?') + usp.toString();
  }

  // Body
  let body: string | undefined;
  if (req.body.mode === 'raw' && req.body.raw) {
    body = req.body.raw;
    if (req.body.rawType === 'json' && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    } else if (req.body.rawType === 'xml' && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/xml';
    } else if (req.body.rawType === 'html' && !headers['Content-Type']) {
      headers['Content-Type'] = 'text/html';
    } else if (req.body.rawType === 'text' && !headers['Content-Type']) {
      headers['Content-Type'] = 'text/plain';
    }
  } else if (req.body.mode === 'x-www-form-urlencoded') {
    const usp = new URLSearchParams();
    for (const kv of enabled(req.body.urlEncoded)) {
      if (kv.key) usp.append(kv.key, kv.value);
    }
    body = usp.toString();
    if (!headers['Content-Type']) {
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
    }
  } else if (req.body.mode === 'form-data') {
    // The proxy currently sends as urlencoded fallback for simplicity.
    const usp = new URLSearchParams();
    for (const kv of enabled(req.body.formData)) {
      if (kv.key) usp.append(kv.key, kv.value);
    }
    body = usp.toString();
    if (!headers['Content-Type']) {
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
    }
  }

  return { method: req.method, url, headers, body };
};

export const sendRequest = async (req: RequestData): Promise<ResponseData> => {
  const prepared = prepareRequest(req);
  const started = performance.now();
  try {
    const r = await fetch('/api/proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prepared),
    });
    const json = (await r.json()) as ResponseData;
    return json;
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      time: Math.round(performance.now() - started),
    };
  }
};
