# callmyapi

A calmer, local API client. Make HTTP requests, organize them in collections,
paste a cURL command to build a request instantly, and import your existing
Postman exports. Minimal yellow-and-white interface — no clutter, no gradients.

![callmyapi — request and response](docs/screenshot-request.png)

<details>
<summary>Empty state</summary>

![callmyapi — empty state](docs/screenshot.png)

</details>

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

## Production build

```bash
npm run build
npm start
```

Then open http://localhost:3001 — Express serves the built UI.
