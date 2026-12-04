const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('v1 (will crash in 60s)');
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`sentinel-demo-app (crash-later) listening on port ${PORT}`);
  setTimeout(() => {
    console.error('Fatal runtime crash after 60s');
    process.exit(1);
  }, 60000);
});