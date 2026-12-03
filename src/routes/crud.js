const { Router } = require('express');

function createCrudRouter(service, { readId = Number, readBody = (body) => body } = {}) {
  const router = Router();
  router.get('/', async (_req, res) => res.json(await service.list()));
  router.get('/:id', async (req, res) => {
    const resource = await service.get(readId(req.params.id));
    if (!resource) return res.status(404).json({ error: 'Recurso no encontrado' });
    res.json(resource);
  });
  router.post('/', async (req, res) => {
    const resource = await service.create(readBody(req.body));
    res.location(req.baseUrl + '/' + resource.id).status(201).json(resource);
  });
  router.put('/:id', async (req, res) => {
    const resource = await service.update(readId(req.params.id), readBody(req.body));
    if (!resource) return res.status(404).json({ error: 'Recurso no encontrado' });
    res.json(resource);
  });
  router.delete('/:id', async (req, res) => {
    const removed = await service.remove(readId(req.params.id));
    if (!removed) return res.status(404).json({ error: 'Recurso no encontrado' });
    res.sendStatus(204);
  });
  return router;
}

module.exports = createCrudRouter;
