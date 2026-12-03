const express = require('express');
const createCrudRouter = require('./routes/crud');
const authorsService = require('./services/authors');
const postsService = require('./services/posts');
const { HttpError, handleError } = require('./middlewares/errors');
const { readId, readAuthor, readPost } = require('./validation');

function createApp(pool) {
  const app = express();
  const posts = postsService(pool);
  app.use(express.json());
  app.get('/posts/author/:authorId', async (req, res) => {
    const results = await posts.forAuthor(readId(req.params.authorId));
    if (!results) throw new HttpError(404, 'Autor no encontrado');
    res.json(results);
  });
  app.use('/authors', createCrudRouter(authorsService(pool), readAuthor));
  app.use('/posts', createCrudRouter(posts, readPost));
  app.use((_req, _res, next) => next(new HttpError(404, 'Ruta no encontrada')));
  app.use(handleError);
  return app;
}

module.exports = createApp;
