const express = require('express');

const DATABASE_URL = process.env.DATABASE_URL;
console.log('DATABASE_URL configured, length:', DATABASE_URL.length);

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('v1 (needs-env)');
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`sentinel-demo-app (needs-env) listening on port ${PORT}`);
});