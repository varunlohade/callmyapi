import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Proxy any HTTP request from the UI. We do this server-side to bypass browser
// CORS restrictions, which is the same trick the Postman desktop app uses.
app.post('/api/proxy', async (req, res) => {
  const { method = 'GET', url, headers = {}, body } = req.body || {};
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'url is required' });
  }

  const cleanHeaders = {};
  for (const [k, v] of Object.entries(headers)) {
    if (k && v != null) cleanHeaders[k] = String(v);
  }

  const init = { method, headers: cleanHeaders, redirect: 'follow' };
  if (!['GET', 'HEAD'].includes(method.toUpperCase()) && body != null && body !== '') {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
  }

  const started = performance.now();
  try {
    const upstream = await fetch(url, init);
    const buf = Buffer.from(await upstream.arrayBuffer());
    const elapsed = Math.round(performance.now() - started);

    const respHeaders = [];
    upstream.headers.forEach((value, key) => respHeaders.push({ key, value }));

    res.json({
      ok: true,
      status: upstream.status,
      statusText: upstream.statusText,
      headers: respHeaders,
      body: buf.toString('utf8'),
      size: buf.byteLength,
      time: elapsed,
    });
  } catch (err) {
    const elapsed = Math.round(performance.now() - started);
    res.json({
      ok: false,
      error: err?.message || String(err),
      time: elapsed,
    });
  }
});

// Serve the built UI in production.
if (process.env.NODE_ENV === 'production') {
  const dist = path.join(__dirname, 'dist');
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`callmyapi server running on http://localhost:${PORT}`);
});
