const express = require('express');
const _ = require('lodash');

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send(_.trim(' v1 (old-dep) '));
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', lodash: _.VERSION });
});

app.listen(PORT, () => {
  console.log(`sentinel-demo-app (old-dep) listening on port ${PORT}`);
});