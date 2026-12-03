const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readId, readAuthor, readPost } = require('../src/validation');
const { handleError } = require('../src/middlewares/errors');

test('los IDs respetan el rango INTEGER de PostgreSQL', () => {
  assert.equal(readId('2147483647'), 2147483647);
  for (const value of ['0', '-1', '1e2', '1.5', '2147483648']) {
    assert.throws(() => readId(value), { status: 400 });
  }
});

test('el autor necesita nombre, email válido y bio de tipo texto o null', () => {
  assert.deepEqual(readAuthor({ name: ' Ana ', email: 'ana@example.com' }), {
    name: 'Ana', email: 'ana@example.com', bio: null
  });
  assert.throws(() => readAuthor({ name: ' ', email: 'ana@example.com' }), { status: 400 });
  assert.throws(() => readAuthor({ name: 'Ana', email: 'ana@' }), { status: 400 });
  assert.throws(() => readAuthor({ name: 'Ana', email: 'ana@example.com', bio: {} }), { status: 400 });
});

test('la publicación valida sus campos obligatorios y tipos', () => {
  const post = { title: 'Node', content: 'Express', author_id: 1, published: false };
  assert.deepEqual(readPost(post), post);
  for (const patch of [{ title: '' }, { content: ' ' }, { author_id: '1' }, { published: 'false' }]) {
    assert.throws(() => readPost({ ...post, ...patch }), { status: 400 });
  }
});

test('los errores esperados de PostgreSQL se convierten en respuestas JSON', () => {
  const res = {
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; }
  };
  handleError({ code: '23505', constraint: 'authors_email_key' }, null, res);
  assert.equal(res.code, 409);
  assert.deepEqual(res.body, { error: 'El email ya está registrado' });
  handleError({ code: '23503', constraint: 'posts_author_id_fkey' }, null, res);
  assert.equal(res.code, 400);
  assert.deepEqual(res.body, { error: 'El author_id debe corresponder a un autor existente' });
});
