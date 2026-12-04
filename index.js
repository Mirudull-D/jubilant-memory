const express = require('express');

// Official AWS documentation dummy key (not real) for Pre-flight Guard testing.
const FAKE_AWS_ACCESS_KEY_ID = 'AKIAIOSFODNN7EXAMPLE';

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('v1 (leaked-secret)');
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', keyLoaded: Boolean(FAKE_AWS_ACCESS_KEY_ID) });
});

app.listen(PORT, () => {
  console.log(`sentinel-demo-app (leaked-secret) listening on port ${PORT}`);
});