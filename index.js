const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('v1');
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', version: 'v1' });
});

app.listen(PORT, () => {
  console.log(`sentinel-demo-app v1 listening on port ${PORT}`);
});
