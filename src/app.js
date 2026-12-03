const express = require('express');
const createCrudRouter = require('./routes/crud');
const authorsService = require('./services/authors');
const postsService = require('./services/posts');

function createApp(pool) {
  const app = express();
  const posts = postsService(pool);
  app.use(express.json());
  app.get('/posts/author/:authorId', async (req, res) => {
    const results = await posts.forAuthor(Number(req.params.authorId));
    if (!results) return res.status(404).json({ error: 'Autor no encontrado' });
    res.json(results);
  });
  app.use('/authors', createCrudRouter(authorsService(pool)));
  app.use('/posts', createCrudRouter(posts));
  return app;
}

module.exports = createApp;
