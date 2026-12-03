const express = require('express');

function createApp() {
  const app = express();
  app.use(express.json());
  app.get('/authors', (_req, res) => res.json([]));
  app.get('/posts', (_req, res) => res.json([]));
  return app;
}

module.exports = createApp;
