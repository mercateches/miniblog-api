class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function handleError(error, _req, res, next) {
  if (res.headersSent) return next(error);

  let response = error;
  if (error.type === 'entity.parse.failed') {
    response = new HttpError(400, 'JSON inválido');
  } else if (error.type === 'entity.too.large') {
    response = new HttpError(413, 'El cuerpo de la solicitud es demasiado grande');
  } else if (error.type === 'charset.unsupported' || error.type === 'encoding.unsupported') {
    response = new HttpError(415, 'Codificación del cuerpo no admitida');
  } else if (error instanceof URIError && error.status === 400) {
    response = new HttpError(400, 'Ruta inválida');
  } else if (error.code === '23505' && error.constraint === 'authors_email_key') {
    response = new HttpError(409, 'El email ya está registrado');
  } else if (error.code === '23503' && error.constraint === 'posts_author_id_fkey') {
    response = new HttpError(400, 'El author_id debe corresponder a un autor existente');
  }

  if (response instanceof HttpError) {
    return res.status(response.status).json({ error: response.message });
  }

  console.error('Error interno de MiniBlog:', error.code ?? error.name);
  res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = { HttpError, handleError };
