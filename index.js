const express = require('express');
const fs = require('fs');
const os = require('os');

const PORT = process.env.PORT || 3000;
const VERSION = 'v3';
const CRASH_FLAG = '/app/state/.sentinel_demo_crashed';
const startedAt = Date.now();

// If the crash button was clicked in this container, keep crashing on restart so
// Docker enters a restart loop and Sentinel's Flight Recorder triggers auto-rollback.
if (fs.existsSync(CRASH_FLAG)) {
  console.error(`[${VERSION}] FATAL: Persistent crash state detected after button trigger`);
  console.error('Error: connect ECONNREFUSED 127.0.0.1:5432');
  setTimeout(() => process.exit(1), 400);
}

const app = express();
app.use(express.json());

function stats() {
  return {
    version: VERSION,
    healthy: true,
    uptime_s: Math.floor((Date.now() - startedAt) / 1000),
    hostname: os.hostname(),
    rss_mb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
    has_database_url: Boolean(process.env.DATABASE_URL),
  };
}

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', ...stats() });
});

app.get('/api/status', (req, res) => res.json(stats()));

app.post('/trigger-error', (req, res) => {
  console.error(`[${VERSION}] FATAL: Production error triggered from UI`);
  console.error('Error: connect ECONNREFUSED 127.0.0.1:5432');
  try { fs.writeFileSync(CRASH_FLAG, String(Date.now())); } catch {}
  res.json({ ok: true, version: VERSION, message: 'Fatal error triggered — crashing container for Sentinel auto-rollback...' });
  setTimeout(() => process.exit(1), 300);
});

const HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Sentinel Demo · ${VERSION}</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
    font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    background: radial-gradient(circle at top, #1e1b4b 0%, #090d16 65%);
    color: #f8fafc;
  }
  .card {
    width: 100%; max-width: 520px; text-align: center;
    background: rgba(15, 23, 42, 0.88); border: 1px solid #312e81;
    border-radius: 20px; padding: 36px 28px; box-shadow: 0 24px 60px rgba(0,0,0,0.5);
  }
  .ver-badge {
    display: inline-block; font-family: ui-monospace, monospace;
    font-size: 38px; font-weight: 800; letter-spacing: 0.04em;
    padding: 8px 26px; border-radius: 999px; margin-bottom: 14px;
    background: linear-gradient(135deg, #6366f1, #a855f7); color: #fff;
    box-shadow: 0 0 32px rgba(139, 92, 246, 0.45);
  }
  h1 { margin: 0 0 8px; font-size: 22px; font-weight: 700; }
  .meta { font-family: ui-monospace, monospace; font-size: 13px; color: #94a3b8; margin-bottom: 28px; }
  .crash-btn {
    width: 100%; cursor: pointer; padding: 18px 24px; border-radius: 14px;
    border: 1px solid #f43f5e; background: linear-gradient(135deg, #e11d48, #be123c);
    color: #fff; font-size: 18px; font-weight: 700; letter-spacing: 0.01em;
    box-shadow: 0 10px 28px rgba(225, 29, 72, 0.35); transition: transform 0.12s, opacity 0.15s;
  }
  .crash-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.08); }
  .crash-btn:disabled { opacity: 0.6; cursor: wait; }
  .status {
    margin-top: 20px; min-height: 48px; padding: 12px 14px; border-radius: 10px;
    background: #0b1120; border: 1px solid #1e293b;
    font-family: ui-monospace, monospace; font-size: 12.5px; color: #38bdf8;
    display: flex; align-items: center; justify-content: center;
  }
  .status.err { color: #fb7185; border-color: #881337; }
</style>
</head>
<body>
<div class="card">
  <div class="ver-badge">VERSION ${VERSION}</div>
  <h1>Sentinel Self-Healing Demo</h1>
  <div class="meta" id="meta">Status: HEALTHY 200 &nbsp;•&nbsp; Uptime: 0s</div>
  <button class="crash-btn" id="btn" onclick="triggerCrash()">
    Trigger Fatal Error &amp; Auto-Rollback
  </button>
  <div class="status" id="status">Running ${VERSION}. Click above to crash and watch Sentinel roll back to previous version.</div>
</div>
<script>
  const CURRENT = '${VERSION}';
  const btn = document.getElementById('btn');
  const statusEl = document.getElementById('status');
  const metaEl = document.getElementById('meta');
  let crashed = false;

  async function triggerCrash() {
    crashed = true;
    btn.disabled = true;
    btn.textContent = 'Crashing ' + CURRENT + '…';
    statusEl.className = 'status err';
    statusEl.textContent = 'Fatal error sent! Waiting for Sentinel Flight Recorder to roll back…';
    try { await fetch('/trigger-error', { method: 'POST' }); } catch {}
  }

  async function poll() {
    try {
      const r = await fetch('/api/status', { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const s = await r.json();
      if (s.version && s.version !== CURRENT) {
        statusEl.className = 'status';
        statusEl.textContent = 'Rolled back to ' + s.version + '! Reloading…';
        location.reload();
        return;
      }
      metaEl.textContent = 'Status: HEALTHY 200  •  Version: ' + s.version + '  •  Uptime: ' + s.uptime_s + 's';
    } catch {
      metaEl.textContent = 'Status: CRASHED / RECOVERING…';
      if (crashed) {
        statusEl.className = 'status err';
        statusEl.textContent = 'Container crashed — Sentinel is detecting & rolling back to previous version…';
      }
    }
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
