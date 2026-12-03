BEGIN;
INSERT INTO authors (name, email, bio) VALUES
  ('Ana García', 'ana@example.com', 'Desarrolladora backend'),
  ('Carlos Ruiz', 'carlos@example.com', 'Escritor técnico'),
  ('María López', 'maria@example.com', 'Ingeniera de software')
ON CONFLICT (email) DO NOTHING;

INSERT INTO posts (author_id, title, content, published)
SELECT authors.id, seed.title, seed.content, seed.published
FROM (VALUES
  ('ana@example.com', 'Introducción a Node.js', 'Cómo ejecutar JavaScript en el servidor.', TRUE),
  ('carlos@example.com', 'Consultas con PostgreSQL', 'Primeros pasos con SQL.', TRUE),
  ('ana@example.com', 'Diseño de APIs REST', 'Nombres de recursos y métodos HTTP.', TRUE),
  ('maria@example.com', 'Errores en Express', 'Cómo centralizar respuestas de error.', FALSE),
  ('maria@example.com', 'Promesas y async/await', 'Un borrador sobre código asíncrono.', FALSE)
) AS seed(email, title, content, published)
JOIN authors ON authors.email = seed.email
WHERE NOT EXISTS (
  SELECT 1 FROM posts WHERE author_id = authors.id AND title = seed.title
);
COMMIT;
