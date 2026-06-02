// A built-in frontend-under-test, used to demonstrate the UI Test harness loop
// end to end without needing a Figma design first. It is a self-contained HTML
// document that follows the harness contract:
//
//   The harness posts:  { source: 'callmyapi', state, payload? }
//   The frontend renders the matching UI. It owns its own sample data for the
//   success / empty / edge states; for 'live' it parses payload.body.
//
// Any Figma-generated frontend follows this same shape — implement render(state,
// payload) and the state switcher drives it identically.

export const SAMPLE_FRONTEND_HTML = /* html */ `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root {
    --bg: #ffffff; --text: #1a1a17; --muted: #8a8a80;
    --accent: #ffd400; --accent-tint: #fff8cc; --border: #ecebe4;
    --panel: #faf9f5; --danger: #c0392b; --danger-tint: #fdecea;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; font: 14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    color: var(--text); background: var(--bg); -webkit-font-smoothing: antialiased;
  }
  .wrap { max-width: 640px; margin: 0 auto; padding: 28px 20px 48px; }
  .head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 20px; }
  .head h1 { font-size: 20px; font-weight: 650; letter-spacing: -0.02em; margin: 0; }
  .count { font-size: 12px; color: var(--muted); }
  .card {
    display: flex; align-items: center; gap: 14px; padding: 14px 16px;
    border: 1px solid var(--border); border-radius: 14px; margin-bottom: 10px; background: var(--bg);
  }
  .thumb { width: 44px; height: 44px; border-radius: 11px; background: var(--accent-tint); flex: none;
    display: flex; align-items: center; justify-content: center; font-size: 20px; }
  .info { min-width: 0; flex: 1; }
  .name { font-weight: 600; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .desc { color: var(--muted); font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .price { font-variant-numeric: tabular-nums; font-weight: 650; font-size: 14px; }
  /* skeleton */
  .sk { background: linear-gradient(90deg, #f2f1ea 25%, #f8f7f1 37%, #f2f1ea 63%); background-size: 400% 100%;
    animation: sh 1.2s ease-in-out infinite; border-radius: 6px; }
  @keyframes sh { 0% { background-position: 100% 0 } 100% { background-position: 0 0 } }
  .sk.thumb { animation: sh 1.2s ease-in-out infinite; }
  .sk.line { height: 11px; }
  /* state blocks */
  .state { text-align: center; padding: 56px 24px; }
  .state .glyph { width: 56px; height: 56px; border-radius: 16px; margin: 0 auto 16px;
    display: flex; align-items: center; justify-content: center; font-size: 26px; background: var(--accent-tint); }
  .state.err .glyph { background: var(--danger-tint); }
  .state h2 { font-size: 17px; font-weight: 650; margin: 0 0 6px; letter-spacing: -0.01em; }
  .state p { color: var(--muted); margin: 0 auto; max-width: 320px; font-size: 13px; }
  .code { display: inline-block; margin-bottom: 12px; font-variant-numeric: tabular-nums;
    font-weight: 700; font-size: 12px; padding: 3px 9px; border-radius: 999px; background: var(--danger-tint); color: var(--danger); }
  .retry { margin-top: 18px; height: 34px; padding: 0 16px; border: 0; border-radius: 9px;
    background: var(--accent); color: var(--text); font-weight: 600; font-size: 12.5px; cursor: pointer; }
</style>
</head>
<body>
  <div class="wrap" id="root"></div>
<script>
  // ── Frontend's own sample data, per state ────────────────────────────────
  var SAMPLE = [
    { name: 'Aurora Desk Lamp', desc: 'Warm dimmable LED, walnut base', price: 89, icon: '💡' },
    { name: 'Field Notes Trio', desc: 'Pocket notebooks, dot grid', price: 12, icon: '📓' },
    { name: 'Ceramic Pour-Over', desc: 'Single-cup, matte glaze', price: 34, icon: '☕️' },
    { name: 'Linen Apron', desc: 'Stonewashed, adjustable strap', price: 48, icon: '🧵' },
  ];
  var EDGE = [
    { name: 'Limited-Edition Hand-Thrown Stoneware Pour-Over Coffee Dripper with Reactive Ash Glaze (Set of Two)',
      desc: 'An unusually long product description that keeps going to see whether the layout truncates gracefully or blows out the card width on smaller viewports.', price: 1299999, icon: '☕️' },
  ];
  for (var i = 0; i < 40; i++) EDGE.push({ name: 'Bulk Item #' + (i+1), desc: 'Stress-testing list length', price: i * 7, icon: '📦' });

  var ERRORS = {
    'http-401': { code: '401', title: 'Sign in required', msg: 'Your session expired. Sign in again to view products.' },
    'http-403': { code: '403', title: 'Access denied', msg: 'This catalog is restricted for your account.' },
    'http-404': { code: '404', title: 'Catalog not found', msg: 'We couldn\\'t find the catalog at that endpoint.' },
    'http-429': { code: '429', title: 'Slow down', msg: 'Too many requests. Give it a moment and retry.' },
    'http-500': { code: '500', title: 'Something broke', msg: 'The server hit an error. This one\\'s on us — try again.' },
    'error-network': { code: 'NET', title: 'Can\\'t reach the server', msg: 'Check your connection or the endpoint URL, then retry.' },
  };

  var money = function (n) { return '$' + Number(n).toLocaleString(); };
  var esc = function (s) { return String(s).replace(/[&<>]/g, function (c) { return ({ '&':'&amp;','<':'&lt;','>':'&gt;' })[c]; }); };
  var root = document.getElementById('root');

  function listHTML(items) {
    var rows = items.map(function (p) {
      return '<div class="card"><div class="thumb">' + (p.icon || '🛍️') + '</div>' +
        '<div class="info"><div class="name">' + esc(p.name) + '</div>' +
        '<div class="desc">' + esc(p.desc || '') + '</div></div>' +
        '<div class="price">' + money(p.price) + '</div></div>';
    }).join('');
    return '<div class="head"><h1>Products</h1><span class="count">' + items.length + ' items</span></div>' + rows;
  }

  function skeleton() {
    var rows = '';
    for (var i = 0; i < 4; i++) {
      rows += '<div class="card"><div class="sk thumb" style="width:44px;height:44px;border-radius:11px"></div>' +
        '<div class="info"><div class="sk line" style="width:55%;margin-bottom:7px"></div>' +
        '<div class="sk line" style="width:80%"></div></div>' +
        '<div class="sk line" style="width:46px;height:13px"></div></div>';
    }
    return '<div class="head"><h1>Products</h1><span class="count">loading…</span></div>' + rows;
  }

  function emptyBlock() {
    return '<div class="state"><div class="glyph">🗂️</div><h2>No products yet</h2>' +
      '<p>This catalog is empty. When items are added they\\'ll show up here.</p></div>';
  }

  function errorBlock(e) {
    return '<div class="state err"><div class="glyph">⚠️</div>' +
      '<span class="code">' + e.code + '</span>' +
      '<h2>' + e.title + '</h2><p>' + e.msg + '</p>' +
      '<button class="retry" onclick="parent.postMessage({source:\\'callmyapi-frontend\\',kind:\\'retry\\'},\\'*\\')">Retry</button></div>';
  }

  function idleBlock() {
    return '<div class="state"><div class="glyph">🧪</div><h2>Pick a state to test</h2>' +
      '<p>Use the state switcher on the right, or hit <b>Live</b> to fire the bound request.</p></div>';
  }

  // ── The harness contract ─────────────────────────────────────────────────
  function render(state, payload) {
    if (state === 'loading') return void (root.innerHTML = skeleton());
    if (state === 'idle')    return void (root.innerHTML = idleBlock());
    if (state === 'success') return void (root.innerHTML = listHTML(SAMPLE));
    if (state === 'empty')   return void (root.innerHTML = emptyBlock());
    if (state === 'edge')    return void (root.innerHTML = listHTML(EDGE));
    if (ERRORS[state])       return void (root.innerHTML = errorBlock(ERRORS[state]));

    if (state === 'live') {
      var p = payload || {};
      if (!p.ok) return void (root.innerHTML = errorBlock(ERRORS['error-network']));
      var st = p.status || 0;
      if (st >= 400) {
        var key = 'http-' + st;
        return void (root.innerHTML = errorBlock(ERRORS[key] || { code: String(st), title: 'Request failed', msg: p.statusText || 'The request returned ' + st + '.' }));
      }
      // Try to coerce the response body into a list of products.
      var items = [];
      try {
        var data = JSON.parse(p.body || 'null');
        var arr = Array.isArray(data) ? data
          : Array.isArray(data && data.products) ? data.products
          : Array.isArray(data && data.items) ? data.items
          : Array.isArray(data && data.data) ? data.data : [];
        items = arr.map(function (x) {
          return {
            name: x.name || x.title || x.id || 'Untitled',
            desc: x.description || x.desc || x.category || '',
            price: x.price != null ? x.price : (x.cost != null ? x.cost : 0),
            icon: '🛍️',
          };
        });
      } catch (e) { items = []; }
      root.innerHTML = items.length ? listHTML(items) : emptyBlock();
      return;
    }
    root.innerHTML = idleBlock();
  }

  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || d.source !== 'callmyapi') return;
    render(d.state, d.payload);
  });

  // Announce readiness so the harness can push the current state.
  render('idle');
  parent.postMessage({ source: 'callmyapi-frontend', kind: 'ready' }, '*');
</script>
</body>
</html>`;
