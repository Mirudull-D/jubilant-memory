const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('v2-bad-health');
});

app.get('/health', (req, res) => {
  res.status(500).json({ status: 'error', reason: 'simulated health failure' });
});

app.listen(PORT, () => {
  console.log(`sentinel-demo-app (bad-health) listening on port ${PORT}`);
});