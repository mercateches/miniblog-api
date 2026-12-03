const { test, before, after, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const request = require('supertest');
const createApp = require('../src/app');
const createPool = require('../src/db');

let pool;
let client;
let api;

before(async () => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('Configurá TEST_DATABASE_URL para miniblog_pi2_test');
  pool = createPool(url);
  const { rows: [database] } = await pool.query('SELECT current_database() AS name');
  if (database.name !== 'miniblog_pi2_test') {
    throw new Error('La suite requiere la base miniblog_pi2_test');
  }
});

after(async () => {
  await pool?.end();
});

beforeEach(async () => {
  client = await pool.connect();
  await client.query('BEGIN');
  api = request(createApp(client));
});

afterEach(async () => {
  if (!client) return;
  try {
    await client.query('ROLLBACK');
  } finally {
    client.release();
    client = undefined;
  }
});

function authorData() {
  return { name: 'Autora de prueba', email: `${randomUUID()}@example.com` };
}

async function createAuthor(body = authorData()) {
  const { body: author } = await api.post('/authors').send(body).expect(201);
  return author;
}

function createPost(authorId) {
  return api.post('/posts').send({ title: 'Node', content: 'Express', author_id: authorId });
}

test('crea, lista, obtiene y actualiza un autor', async () => {
  const input = authorData();
  const author = await createAuthor(input);
  const { body: list } = await api.get('/authors').expect(200);
  assert.ok(list.some(({ id }) => id === author.id));
  await api.get(`/authors/${author.id}`).expect(200, author);
  const { body: updated } = await api.put(`/authors/${author.id}`)
    .send({ ...input, name: 'Nombre actualizado' }).expect(200);
  assert.equal(updated.name, 'Nombre actualizado');
});

test('rechaza autores inválidos y correos repetidos', async () => {
  await api.post('/authors').send({ name: ' ', email: 'x@example.com' }).expect(400);
  const input = authorData();
  await createAuthor(input);
  await api.post('/authors').send(input).expect(409, { error: 'El email ya está registrado' });
});

test('crea y lista publicaciones con el detalle del autor', async () => {
  const author = await createAuthor();
  await api.get(`/posts/author/${author.id}`).expect(200, []);
  const { body: post } = await createPost(author.id).expect(201);
  assert.equal(post.published, false);
  const { body: posts } = await api.get('/posts').expect(200);
  assert.ok(posts.some(({ id }) => id === post.id));
  const { body: related } = await api.get(`/posts/author/${author.id}`).expect(200);
  assert.equal(related.length, 1);
  assert.equal(related[0].id, post.id);
  assert.equal(related[0].author.id, author.id);
  assert.equal(related[0].author.email, author.email);
});

test('actualiza y elimina una publicación', async () => {
  const author = await createAuthor();
  const { body: post } = await createPost(author.id).expect(201);
  const path = `/posts/${post.id}`;
  await api.get(path).expect(200, post);
  await api.put(path)
    .send({ title: 'Post actualizado', content: post.content, author_id: author.id, published: true })
    .expect(200, { ...post, title: 'Post actualizado', published: true });
  await api.delete(path).expect(204);
  await api.get(path).expect(404);
  await api.delete(path).expect(404);
});

test('eliminar un autor borra sus publicaciones en cascada', async () => {
  const author = await createAuthor();
  const { body: post } = await createPost(author.id).expect(201);
  await api.delete(`/authors/${author.id}`).expect(204);
  await api.get(`/posts/${post.id}`).expect(404);
  await api.get(`/posts/author/${author.id}`).expect(404, { error: 'Autor no encontrado' });
  await api.delete(`/authors/${author.id}`).expect(404);
});

test('rechaza una publicación cuyo autor no existe', async () => {
  const author = await createAuthor();
  await api.delete(`/authors/${author.id}`).expect(204);
  await createPost(author.id).expect(400, { error: 'El author_id debe corresponder a un autor existente' });
});

test('devuelve errores JSON para IDs inválidos, JSON malformado y rutas desconocidas', async () => {
  await api.get('/authors/0').expect(400);
  await api.get('/posts/author/2147483648').expect(400);
  await api.post('/posts').type('json').send('{"title":').expect(400, { error: 'JSON inválido' });
  await api.get('/desconocida').expect(404, { error: 'Ruta no encontrada' });
});
