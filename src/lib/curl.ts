import { HttpMethod, KeyValue, RequestData, emptyRequest, newKeyValue } from '../types';
import { prepareRequest } from './request';

// ─────────────────────────────────────────────────────────────────────────────
// Export: RequestData → cURL
// ─────────────────────────────────────────────────────────────────────────────

// Single-quote escape for POSIX shells. Closes/reopens the quote around `'`.
const shellEscape = (s: string): string => `'${s.replace(/'/g, `'\\''`)}'`;

export const toCurl = (req: RequestData): string => {
  const { method, url, headers, body } = prepareRequest(req);
  const parts: string[] = ['curl'];

  if (method.toUpperCase() !== 'GET') {
    parts.push('-X', method.toUpperCase());
  }
  parts.push(shellEscape(url));

  for (const [k, v] of Object.entries(headers)) {
    parts.push('-H', shellEscape(`${k}: ${v}`));
  }

  if (body != null && body !== '') {
    parts.push('--data-raw', shellEscape(body));
  }

  return parts.join(' \\\n  ');
};

// ─────────────────────────────────────────────────────────────────────────────
// Import: cURL → RequestData
// ─────────────────────────────────────────────────────────────────────────────

// A small shell-aware tokenizer. Honors single quotes, double quotes (with
// escapes), $'…' ANSI-C quoting, and backslash line-continuations — enough to
// faithfully parse the cURL snippets browsers and API docs hand out.
function tokenize(input: string): string[] {
  const tokens: string[] = [];
  const n = input.length;
  let cur = '';
  let has = false;
  let i = 0;

  while (i < n) {
    const c = input[i];

    if (c === '\\') {
      const next = input[i + 1];
      if (next === '\n') { i += 2; continue; }
      if (next === '\r' && input[i + 2] === '\n') { i += 3; continue; }
      if (next !== undefined) { cur += next; has = true; i += 2; continue; }
      i += 1;
      continue;
    }

    if (c === "'") {
      has = true;
      i += 1;
      while (i < n && input[i] !== "'") { cur += input[i]; i += 1; }
      i += 1; // closing quote
      continue;
    }

    if (c === '$' && input[i + 1] === "'") {
      has = true;
      i += 2;
      const esc: Record<string, string> = { n: '\n', t: '\t', r: '\r', "'": "'", '\\': '\\' };
      while (i < n && input[i] !== "'") {
        if (input[i] === '\\' && i + 1 < n) {
          cur += esc[input[i + 1]] ?? input[i + 1];
          i += 2;
          continue;
        }
        cur += input[i];
        i += 1;
      }
      i += 1;
      continue;
    }

    if (c === '"') {
      has = true;
      i += 1;
      while (i < n && input[i] !== '"') {
        if (input[i] === '\\' && i + 1 < n && '"\\$`'.includes(input[i + 1])) {
          cur += input[i + 1];
          i += 2;
          continue;
        }
        cur += input[i];
        i += 1;
      }
      i += 1;
      continue;
    }

    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
      if (has) { tokens.push(cur); cur = ''; has = false; }
      i += 1;
      continue;
    }

    cur += c;
    has = true;
    i += 1;
  }

  if (has) tokens.push(cur);
  return tokens;
}

const METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

// Flags that consume a following value but that we intentionally ignore.
const IGNORED_WITH_VALUE = new Set([
  '-o', '--output', '-m', '--max-time', '--connect-timeout', '-w', '--write-out',
  '--retry', '--cert', '--key', '--cacert', '--proxy', '-x', '--resolve',
  '--limit-rate', '-T', '--upload-file',
]);

const deriveName = (url: string): string => {
  try {
    const u = new URL(url);
    const seg = u.pathname.split('/').filter(Boolean).pop();
    return seg || u.hostname || 'Imported request';
  } catch {
    return 'Imported request';
  }
};

export interface ParsedCurl {
  request: RequestData;
  name: string;
}

/**
 * Parse a cURL command into our internal RequestData. Returns null when the
 * input clearly isn't a cURL command. Designed to be forgiving: unknown flags
 * are skipped rather than throwing.
 */
export const parseCurl = (raw: string): ParsedCurl | null => {
  const text = raw.trim();
  if (!text) return null;

  const tokens = tokenize(text);
  if (tokens.length === 0) return null;

  // Locate the `curl` token; tolerate a leading `$ ` prompt or an absolute path.
  const curlIdx = tokens.findIndex((t) => t === 'curl' || t.endsWith('/curl'));
  const args = curlIdx >= 0 ? tokens.slice(curlIdx + 1) : tokens;

  const req = emptyRequest();
  const headers: KeyValue[] = [];
  const dataParts: string[] = [];
  const formParts: KeyValue[] = [];
  let url = '';
  let methodExplicit = false;
  let sawBody = false;

  const pushHeader = (h: string) => {
    const idx = h.indexOf(':');
    if (idx === -1) return;
    const key = h.slice(0, idx).trim();
    const value = h.slice(idx + 1).trim();
    if (key) headers.push({ id: crypto.randomUUID(), key, value, enabled: true });
  };

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];

    // Bare argument → the URL.
    if (!arg.startsWith('-')) {
      if (!url) url = arg;
      continue;
    }

    // Support `--flag=value` form.
    let flag = arg;
    let inline: string | null = null;
    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=');
      if (eq !== -1) {
        flag = arg.slice(0, eq);
        inline = arg.slice(eq + 1);
      }
    }
    const take = (): string => (inline !== null ? inline : (args[++i] ?? ''));

    switch (flag) {
      case '-X':
      case '--request': {
        const m = take().toUpperCase();
        if ((METHODS as string[]).includes(m)) req.method = m as HttpMethod;
        methodExplicit = true;
        break;
      }
      case '-H':
      case '--header':
        pushHeader(take());
        break;
      case '-d':
      case '--data':
      case '--data-ascii':
      case '--data-raw':
      case '--data-binary':
        dataParts.push(take());
        sawBody = true;
        break;
      case '--data-urlencode': {
        const v = take();
        const eq = v.indexOf('=');
        if (eq !== -1) {
          dataParts.push(`${v.slice(0, eq)}=${encodeURIComponent(v.slice(eq + 1))}`);
        } else {
          dataParts.push(encodeURIComponent(v));
        }
        sawBody = true;
        break;
      }
      case '-F':
      case '--form': {
        const v = take();
        const eq = v.indexOf('=');
        const key = eq === -1 ? v : v.slice(0, eq);
        const value = eq === -1 ? '' : v.slice(eq + 1);
        formParts.push({ id: crypto.randomUUID(), key, value, enabled: true });
        sawBody = true;
        break;
      }
      case '-u':
      case '--user': {
        const creds = take();
        const idx = creds.indexOf(':');
        req.auth.type = 'basic';
        req.auth.basic.username = idx === -1 ? creds : creds.slice(0, idx);
        req.auth.basic.password = idx === -1 ? '' : creds.slice(idx + 1);
        break;
      }
      case '-b':
      case '--cookie':
        pushHeader(`Cookie: ${take()}`);
        break;
      case '-A':
      case '--user-agent':
        pushHeader(`User-Agent: ${take()}`);
        break;
      case '-e':
      case '--referer':
        pushHeader(`Referer: ${take()}`);
        break;
      case '--url':
        url = take();
        break;
      // Value-less switches we simply ignore.
      case '-L':
      case '--location':
      case '--compressed':
      case '-s':
      case '--silent':
      case '-S':
      case '--show-error':
      case '-k':
      case '--insecure':
      case '-i':
      case '--include':
      case '-v':
      case '--verbose':
      case '-g':
      case '--globoff':
      case '-f':
      case '--fail':
      case '-#':
      case '--progress-bar':
        break;
      default:
        // Flags that swallow a value but mean nothing to us.
        if (IGNORED_WITH_VALUE.has(flag) && inline === null) i += 1;
        break;
    }
  }

  if (!url) return null;

  // Assemble body.
  if (formParts.length > 0) {
    req.body.mode = 'form-data';
    req.body.formData = [...formParts, newKeyValue()];
  } else if (dataParts.length > 0) {
    const rawBody = dataParts.join('&');
    req.body.mode = 'raw';
    req.body.raw = rawBody;
    const ct = headers.find((h) => h.key.toLowerCase() === 'content-type')?.value ?? '';
    const trimmed = rawBody.trim();
    if (/json/i.test(ct) || trimmed.startsWith('{') || trimmed.startsWith('[')) {
      req.body.rawType = 'json';
    } else if (/xml/i.test(ct) || trimmed.startsWith('<')) {
      req.body.rawType = 'xml';
    } else {
      req.body.rawType = 'text';
    }
  }

  // cURL defaults to POST when a body is present and no method was given.
  if (!methodExplicit && sawBody) req.method = 'POST';

  req.url = url;
  req.headers = headers.length > 0 ? [...headers, newKeyValue()] : [newKeyValue()];

  return { request: req, name: deriveName(url) };
};

// Quick heuristic: does this text look like a cURL command? Used to auto-detect
// pastes into the URL bar.
export const looksLikeCurl = (text: string): boolean =>
  /^\s*(\$\s*)?curl\s/i.test(text);
