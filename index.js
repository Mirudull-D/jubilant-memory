const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;
const leak = [];

app.get('/', (req, res) => {
  res.send('v1 (oom)');
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`sentinel-demo-app (oom) listening on port ${PORT}`);
  // Start leaking after startup health check passes so container gets OOM-killed in production.
  setTimeout(() => {
    console.warn('Starting memory leak loop...');
    setInterval(() => {
      leak.push(Buffer.alloc(32 * 1024 * 1024, 1));
    }, 250);
  }, 15000);
});