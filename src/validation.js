const { HttpError } = require('./middlewares/errors');

const maxId = 2147483647;

function readId(value) {
  if (!/^\d+$/.test(value)) throw new HttpError(400, 'El ID debe ser un entero positivo');
  const id = Number(value);
  if (id < 1 || id > maxId) throw new HttpError(400, 'El ID está fuera de rango');
  return id;
}

function requireObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'El cuerpo debe ser un objeto JSON');
  }
}

function requiredText(value, field, max = Infinity) {
  if (typeof value !== 'string' || !value.trim() || value.includes('\u0000')) {
    throw new HttpError(400, `${field} debe ser un texto válido y no vacío`);
  }
  const text = value.trim();
  if ([...text].length > max) throw new HttpError(400, `${field} admite hasta ${max} caracteres`);
  return text;
}

function readAuthor(body) {
  requireObject(body);
  const name = requiredText(body.name, 'name', 100);
  const email = requiredText(body.email, 'email', 150);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'El email debe tener un formato válido');
  }
  if (body.bio != null && (typeof body.bio !== 'string' || body.bio.includes('\u0000'))) {
    throw new HttpError(400, 'bio debe ser texto o null');
  }
  return { name, email, bio: body.bio ?? null };
}

function readPost(body) {
  requireObject(body);
  const title = requiredText(body.title, 'title', 200);
  const content = requiredText(body.content, 'content');
  const { author_id, published } = body;
  if (!Number.isInteger(author_id) || author_id < 1 || author_id > maxId) {
    throw new HttpError(400, 'author_id debe ser un entero positivo válido');
  }
  if (published !== undefined && typeof published !== 'boolean') {
    throw new HttpError(400, 'published debe ser booleano');
  }
  return { title, content, author_id, published };
}

module.exports = { readId, readAuthor, readPost };
