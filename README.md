# callmyapi

A calmer, local API client. Make HTTP requests, organize them in collections,
paste a cURL command to build a request instantly, and import your existing
Postman exports. Minimal yellow-and-white interface — no clutter, no gradients.

![callmyapi — request and response](docs/screenshot-request.png)

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173

## How it works

- **UI**: React + Vite running on port 5173.
- **Proxy**: Node/Express on port 3001. Forwards your requests to the target
  server. This is what bypasses browser CORS, the same trick desktop API
  clients use.
- **Storage**: collections + tabs persisted to `localStorage` in your browser.

## Features

- GET / POST / PUT / PATCH / DELETE / HEAD / OPTIONS
- **Paste cURL → request**: hit *Paste cURL*, or paste a `curl …` command
  straight into the URL bar and callmyapi expands it into method, headers,
  query, body and basic auth.
- Query params, headers
- Auth: Bearer, Basic, API Key (header or query)
- Body: raw (JSON/text/xml/html), form-data, x-www-form-urlencoded
- Response: status, time, size, body (pretty-printed JSON), headers
- Import Postman v2.1 collections (via the **Import** button)
- Copy any request back out as a **cURL** command
- Multiple tabs, unsaved-change indicator, save back to collection

## UI Test mode

Switch to **UI Test** in the header to render a frontend and drive it through
every state your API can produce — so you can check the *design* holds up before
the API ever misbehaves.

![UI Test — success state](docs/uitest-success.png)

Bind one of your saved requests, then flip through the state switcher:

| Group | States |
| --- | --- |
| Lifecycle | idle · loading · success · empty |
| Stress | edge content (long text + huge list) |
| Errors | network error · 401 · 403 · 404 · 429 · 500 |
| Live | fire the **bound request** through the proxy and render the real response |

<details>
<summary>Edge-content and live screenshots</summary>

Edge content — long titles truncate, big lists scroll, large numbers format:

![UI Test — edge content](docs/uitest-edge.png)

Live — the bound request returns real data:

![UI Test — live request](docs/uitest-live.png)

</details>

### Building a frontend from a Figma design

The Figma → HTML/CSS step is **Claude-assisted** (Figma's MCP runs in your
editor, not in the deployed app):

1. In UI Test mode, click **New** and paste your `figma.com` link.
2. Ask Claude (in your editor, with the Figma MCP connected) to *“build this
   Figma design as a callmyapi frontend.”* Claude reads the design and writes a
   self-contained HTML document that follows the harness contract.
3. Paste that HTML into the **New frontend** dialog. The harness then drives
   every state into it.

A ready-made **Sample · Products list** frontend ships in the app so you can see
the whole loop work immediately.

### The harness contract

A frontend-under-test is a self-contained HTML document. The harness commands
*which state to render* over `postMessage`; the frontend owns its own sample
data per state. That keeps the harness independent of any specific data shape.

```js
// Harness → frontend
window.addEventListener('message', (e) => {
  if (!e.data || e.data.source !== 'callmyapi') return;
  render(e.data.state, e.data.payload); // state: 'loading' | 'success' | 'empty'
                                         //      | 'edge' | 'error-network'
                                         //      | 'http-401'… | 'live'
});

// For the 'live' state, payload carries the real response:
//   { ok, status, statusText, body, error, time }

// Announce readiness so the harness pushes the current state:
parent.postMessage({ source: 'callmyapi-frontend', kind: 'ready' }, '*');
// Optional: a Retry button can post { source: 'callmyapi-frontend', kind: 'retry' }
```

The built-in sample (`src/lib/sampleFrontend.ts`) is the reference
implementation. Frontends render in a sandboxed `<iframe>` (`allow-scripts`),
so the document under test can't touch the host app.

## Production build

```bash
npm run build
npm start
```

Then open http://localhost:3001 — Express serves the built UI.
