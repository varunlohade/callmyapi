import {
  Collection,
  CollectionItem,
  HttpMethod,
  KeyValue,
  RequestData,
  RequestItem,
  emptyRequest,
  newKeyValue,
} from '../types';

// Convert a Postman v2.1 collection JSON into our internal model.
// Handles folders, nested folders, requests, headers, query params,
// body (raw/json/form-data/urlencoded), and common auth types.

interface PmHeader { key: string; value?: string; disabled?: boolean; }
interface PmQuery { key: string; value?: string; disabled?: boolean; }
interface PmUrl {
  raw?: string;
  host?: string[];
  path?: string[] | string;
  query?: PmQuery[];
  protocol?: string;
  port?: string;
}
interface PmBody {
  mode?: string;
  raw?: string;
  formdata?: { key: string; value?: string; disabled?: boolean; type?: string }[];
  urlencoded?: { key: string; value?: string; disabled?: boolean }[];
  options?: { raw?: { language?: string } };
}
interface PmAuth {
  type?: string;
  bearer?: { key: string; value: string }[] | Record<string, string>;
  basic?: { key: string; value: string }[] | Record<string, string>;
  apikey?: { key: string; value: string; in?: string }[] | Record<string, string>;
}
interface PmRequest {
  method?: string;
  url?: PmUrl | string;
  header?: PmHeader[];
  body?: PmBody;
  auth?: PmAuth;
}
interface PmItem {
  name?: string;
  item?: PmItem[];
  request?: PmRequest;
}
interface PmCollection {
  info?: { name?: string; _postman_id?: string };
  item?: PmItem[];
  auth?: PmAuth;
}

const toKv = (
  list: { key: string; value?: string; disabled?: boolean }[] | undefined,
): KeyValue[] => {
  if (!list || list.length === 0) return [newKeyValue()];
  return list.map((h) => ({
    id: crypto.randomUUID(),
    key: h.key ?? '',
    value: h.value ?? '',
    enabled: !h.disabled,
  }));
};

const flattenAuthArr = (
  arr: { key: string; value: string }[] | Record<string, string> | undefined,
): Record<string, string> => {
  if (!arr) return {};
  if (Array.isArray(arr)) {
    return Object.fromEntries(arr.map((x) => [x.key, x.value ?? '']));
  }
  return arr;
};

const urlToString = (url: PmUrl | string | undefined): string => {
  if (!url) return '';
  if (typeof url === 'string') return url;
  if (url.raw) return url.raw;
  const host = (url.host ?? []).join('.');
  const path = Array.isArray(url.path) ? url.path.join('/') : url.path ?? '';
  const proto = url.protocol ? `${url.protocol}://` : '';
  const port = url.port ? `:${url.port}` : '';
  let full = `${proto}${host}${port}`;
  if (path) full += `/${path}`;
  return full;
};

const parseRequest = (pm: PmRequest): RequestData => {
  const req = emptyRequest();
  req.method = (pm.method?.toUpperCase() as HttpMethod) || 'GET';
  req.url = urlToString(pm.url);
  req.headers = toKv(pm.header);

  if (typeof pm.url === 'object' && pm.url?.query) {
    req.params = toKv(pm.url.query);
  }

  // Body
  if (pm.body?.mode === 'raw') {
    req.body.mode = 'raw';
    req.body.raw = pm.body.raw ?? '';
    const lang = pm.body.options?.raw?.language;
    if (lang === 'json' || lang === 'xml' || lang === 'html' || lang === 'text') {
      req.body.rawType = lang;
    } else if (req.body.raw.trim().startsWith('{') || req.body.raw.trim().startsWith('[')) {
      req.body.rawType = 'json';
    }
  } else if (pm.body?.mode === 'formdata') {
    req.body.mode = 'form-data';
    req.body.formData = toKv(pm.body.formdata);
  } else if (pm.body?.mode === 'urlencoded') {
    req.body.mode = 'x-www-form-urlencoded';
    req.body.urlEncoded = toKv(pm.body.urlencoded);
  }

  // Auth
  if (pm.auth?.type) {
    const t = pm.auth.type;
    if (t === 'bearer') {
      const v = flattenAuthArr(pm.auth.bearer);
      req.auth.type = 'bearer';
      req.auth.bearer.token = v.token ?? '';
    } else if (t === 'basic') {
      const v = flattenAuthArr(pm.auth.basic);
      req.auth.type = 'basic';
      req.auth.basic.username = v.username ?? '';
      req.auth.basic.password = v.password ?? '';
    } else if (t === 'apikey') {
      const v = flattenAuthArr(pm.auth.apikey);
      req.auth.type = 'apikey';
      req.auth.apikey.key = v.key ?? '';
      req.auth.apikey.value = v.value ?? '';
      req.auth.apikey.in = v.in === 'query' ? 'query' : 'header';
    }
  }

  return req;
};

const parseItem = (it: PmItem): CollectionItem => {
  if (it.item && Array.isArray(it.item)) {
    return {
      type: 'folder',
      id: crypto.randomUUID(),
      name: it.name ?? 'Folder',
      items: it.item.map(parseItem),
    };
  }
  const ri: RequestItem = {
    type: 'request',
    id: crypto.randomUUID(),
    name: it.name ?? 'Request',
    request: parseRequest(it.request ?? {}),
  };
  return ri;
};

export const parsePostmanCollection = (json: unknown): Collection => {
  const data = json as PmCollection;
  if (!data?.info) {
    throw new Error('Not a valid Postman collection (missing "info").');
  }
  return {
    id: crypto.randomUUID(),
    name: data.info.name ?? 'Imported collection',
    items: (data.item ?? []).map(parseItem),
  };
};
