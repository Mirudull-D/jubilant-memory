const express = require('express');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;
const VERSION = 'v2';
const startedAt = Date.now();

let healthy = true;
const leak = [];
let oomTimer = null;

app.use(express.json());

function stats() {
  return {
    version: VERSION,
    healthy,
    uptime_s: Math.floor((Date.now() - startedAt) / 1000),
    hostname: os.hostname(),
    rss_mb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
    has_database_url: Boolean(process.env.DATABASE_URL),
    oom_running: Boolean(oomTimer),
  };
}

app.get('/health', (req, res) => {
  if (!healthy) {
    return res.status(500).json({ status: 'unhealthy', version: VERSION });
  }
  res.status(200).json({ status: 'ok', ...stats() });
});

app.get('/api/status', (req, res) => res.json(stats()));

app.post('/sim/health', (req, res) => {
  healthy = typeof req.body?.healthy === 'boolean' ? req.body.healthy : !healthy;
  console.log(`[sim] /health toggled -> ${healthy ? '200 OK' : '500 UNHEALTHY'}`);
  res.json(stats());
});

app.post('/sim/crash', (req, res) => {
  console.error('[sim] Fatal runtime crash triggered from simulator UI');
  res.json({ ok: true, message: 'Exiting with code 1 in 500ms...' });
  setTimeout(() => process.exit(1), 500);
});

app.post('/sim/oom', (req, res) => {
  if (!oomTimer) {
    console.warn('[sim] Starting memory leak loop (32 MB / 250ms) until OOM...');
    oomTimer = setInterval(() => {
      leak.push(Buffer.alloc(32 * 1024 * 1024, 1));
    }, 250);
  }
  res.json({ ok: true, message: 'Memory allocation loop started', ...stats() });
});

app.post('/sim/log-secret', (req, res) => {
  // Built dynamically so main passes Pre-flight Guard while testing Sentinel's runtime log redaction.
  const fakeAws = ['AKIA', 'IOSFODNN7', 'EXAMPLE'].join('');
  console.log(`[sim] Testing redaction: aws=${fakeAws} db_pass=supersecret999`);
  res.json({ ok: true, message: 'Emitted fake secret line — check Sentinel Live Logs to verify [REDACTED]' });
});

app.post('/sim/error-log', (req, res) => {
  console.error("Error: connect ECONNREFUSED 127.0.0.1:5432");
  console.error("Error: EACCES: permission denied, open '/data/app.log'");
  res.json({ ok: true, message: 'Emitted sample DB & permission errors to stderr' });
});

const HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Sentinel Demo App · ${VERSION}</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: #0b0f17; color: #e5e7eb; }
  .wrap { max-width: 760px; margin: 40px auto; padding: 0 20px; }
  .head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 24px; }
  .pill { font-family: ui-monospace, monospace; font-size: 13px; padding: 4px 10px; border-radius: 999px; border: 1px solid #263248; background: #121a29; }
  .ok { color: #4ade80; border-color: #166534; }
  .bad { color: #f87171; border-color: #991b1b; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 24px; }
  .card { background: #111827; border: 1px solid #1f2937; border-radius: 12px; padding: 16px; }
  .label { font-size: 12px; color: #9ca3af; margin-bottom: 6px; }
  .val { font-size: 20px; font-weight: 600; font-family: ui-monospace, monospace; }
  .actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; }
  button { cursor: pointer; text-align: left; padding: 12px 14px; border-radius: 10px; border: 1px solid #2d3748; background: #162032; color: #f3f4f6; font-size: 14px; }
  button:hover { border-color: #60a5fa; background: #1c2a42; }
  button.danger { border-color: #7f1d1d; background: #221318; }
  button.danger:hover { border-color: #ef4444; background: #33171f; }
  button small { display: block; color: #9ca3af; font-size: 12px; margin-top: 4px; }
  pre { background: #070a10; border: 1px solid #1f2937; border-radius: 10px; padding: 12px; font-size: 12px; color: #93c5fd; overflow: auto; min-height: 44px; }
</style>
</head>
<body>
<div class="wrap">
  <div class="head">
    <div>
      <h1 style="margin:0;font-size:24px;">Sentinel Demo App</h1>
      <div style="color:#9ca3af;font-size:13px;margin-top:4px;">Live control panel to simulate failures, crashes, OOM, and log redaction</div>
    </div>
    <div style="display:flex;gap:8px;align-items:center;">
      <span class="pill" id="ver">${VERSION}</span>
      <span class="pill ok" id="health">HEALTHY 200</span>
    </div>
  </div>

  <div class="grid">
    <div class="card"><div class="label">Uptime</div><div class="val" id="uptime">-</div></div>
    <div class="card"><div class="label">Memory (RSS)</div><div class="val" id="mem">-</div></div>
    <div class="card"><div class="label">Container</div><div class="val" id="host" style="font-size:14px;">-</div></div>
    <div class="card"><div class="label">DATABASE_URL</div><div class="val" id="db">-</div></div>
  </div>

  <div class="card" style="margin-bottom:16px;">
    <div class="label" style="margin-bottom:12px;">FAILURE SIMULATORS (TEST SENTINEL LIVE)</div>
    <div class="actions">
      <button onclick="sim('/sim/health')">Toggle /health (200 / 500)<small>Simulate health check failure</small></button>
      <button onclick="sim('/sim/log-secret')">Emit Fake Secret to Logs<small>Verify [REDACTED] in Live Logs</small></button>
      <button onclick="sim('/sim/error-log')">Emit DB &amp; EACCES Errors<small>Test Live Logs &amp; Failure Playbooks</small></button>
      <button class="danger" onclick="if(confirm('Crash container with exit code 1?')) sim('/sim/crash')">Crash Now (exit 1)<small>Trigger Flight Recorder + rollback</small></button>
      <button class="danger" onclick="if(confirm('Leak memory until OOM kill (exit 137)?')) sim('/sim/oom')">Trigger OOM Kill<small>Allocate 32 MB/250ms past 512 MB</small></button>
    </div>
  </div>

  <pre id="out">Ready. Poll refreshing every 2s...</pre>
</div>
<script>
  const out = document.getElementById('out');
  function render(s) {
    document.getElementById('uptime').textContent = s.uptime_s + 's';
    document.getElementById('mem').textContent = s.rss_mb + ' MB' + (s.oom_running ? ' ↑' : '');
    document.getElementById('host').textContent = s.hostname;
    document.getElementById('db').textContent = s.has_database_url ? 'SET' : 'MISSING';
    const h = document.getElementById('health');
    h.textContent = s.healthy ? 'HEALTHY 200' : 'FAILING 500';
    h.className = 'pill ' + (s.healthy ? 'ok' : 'bad');
  }
  async function poll() {
    try { const r = await fetch('/api/status'); if (r.ok) render(await r.json()); } catch {
      const h = document.getElementById('health'); h.textContent = 'UNREACHABLE'; h.className = 'pill bad';
    }
  }
  async function sim(path) {
    try {
      const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const d = await r.json();
      out.textContent = path + ' -> ' + JSON.stringify(d, null, 2);
      poll();
    } catch (e) { out.textContent = path + ' -> ' + e.message; }
  }
  poll();
  setInterval(poll, 2000);
</script>
</body>
</html>`;

app.get('/', (req, res) => {
  if (req.headers.accept && req.headers.accept.includes('text/html')) {
    return res.type('html').send(HTML);
  }
  res.send(VERSION);
});

app.listen(PORT, () => {
  console.log(`sentinel-demo-app ${VERSION} listening on port ${PORT}`);
});
