export type HttpMethod =
  | 'GET'
  | 'POST'
  | 'PUT'
  | 'DELETE'
  | 'PATCH'
  | 'HEAD'
  | 'OPTIONS';

export interface KeyValue {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export type BodyMode = 'none' | 'raw' | 'form-data' | 'x-www-form-urlencoded';
export type RawType = 'json' | 'text' | 'xml' | 'html';

export interface RequestBody {
  mode: BodyMode;
  raw: string;
  rawType: RawType;
  formData: KeyValue[];
  urlEncoded: KeyValue[];
}

export type AuthType = 'none' | 'bearer' | 'basic' | 'apikey';

export interface RequestAuth {
  type: AuthType;
  bearer: { token: string };
  basic: { username: string; password: string };
  apikey: { key: string; value: string; in: 'header' | 'query' };
}

export interface RequestData {
  method: HttpMethod;
  url: string;
  params: KeyValue[];
  headers: KeyValue[];
  body: RequestBody;
  auth: RequestAuth;
}

export interface RequestItem {
  type: 'request';
  id: string;
  name: string;
  request: RequestData;
}

export interface FolderItem {
  type: 'folder';
  id: string;
  name: string;
  items: CollectionItem[];
}

export type CollectionItem = RequestItem | FolderItem;

export interface Collection {
  id: string;
  name: string;
  items: CollectionItem[];
}

export interface ResponseData {
  ok: boolean;
  status?: number;
  statusText?: string;
  headers?: { key: string; value: string }[];
  body?: string;
  size?: number;
  time: number;
  error?: string;
}

export interface RequestTab {
  id: string;
  name: string;
  request: RequestData;
  response: ResponseData | null;
  loading: boolean;
  dirty: boolean;
  // Reference back to the saved request, if any
  sourceId?: string;
}

// ─── UI Test mode ──────────────────────────────────────────────────────────
// A "frontend under test": a self-contained HTML document that talks to the
// harness over postMessage. It owns its own sample data for each state; the
// harness only commands WHICH state to render (plus the live payload).

export type TestState =
  | 'idle'
  | 'loading'
  | 'success'
  | 'empty'
  | 'edge'
  | 'error-network'
  | 'http-401'
  | 'http-403'
  | 'http-404'
  | 'http-429'
  | 'http-500'
  | 'live';

export interface Frontend {
  id: string;
  name: string;
  figmaUrl?: string;
  html: string; // self-contained HTML implementing the harness contract
  boundRequestId?: string; // collection request id used for the "live" state
  createdAt: number;
}

// The message the harness posts into the frontend iframe.
export interface HarnessMessage {
  source: 'callmyapi';
  state: TestState;
  payload?: {
    ok: boolean;
    status?: number;
    statusText?: string;
    body?: string;
    error?: string;
    time?: number;
  };
}

export const newKeyValue = (key = '', value = ''): KeyValue => ({
  id: crypto.randomUUID(),
  key,
  value,
  enabled: true,
});

export const emptyRequest = (): RequestData => ({
  method: 'GET',
  url: '',
  params: [newKeyValue()],
  headers: [newKeyValue()],
  body: {
    mode: 'none',
    raw: '',
    rawType: 'json',
    formData: [newKeyValue()],
    urlEncoded: [newKeyValue()],
  },
  auth: {
    type: 'none',
    bearer: { token: '' },
    basic: { username: '', password: '' },
    apikey: { key: '', value: '', in: 'header' },
  },
});
