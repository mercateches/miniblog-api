function postsService(pool) {
  return {
    async list() {
      const { rows } = await pool.query('SELECT * FROM posts ORDER BY id');
      return rows;
    },
    async get(id) {
      const { rows } = await pool.query('SELECT * FROM posts WHERE id = $1', [id]);
      return rows[0];
    },
    async forAuthor(authorId) {
      const { rows } = await pool.query(
        `SELECT COALESCE(
           json_agg(to_jsonb(posts) || jsonb_build_object('author', to_jsonb(authors))
             ORDER BY posts.id) FILTER (WHERE posts.id IS NOT NULL),
           '[]'::json
         ) AS posts
         FROM authors LEFT JOIN posts ON posts.author_id = authors.id
         WHERE authors.id = $1 GROUP BY authors.id`,
        [authorId]
      );
      return rows[0]?.posts;
    },
    async create({ title, content, author_id, published }) {
      const { rows } = await pool.query(
        'INSERT INTO posts (title, content, author_id, published) VALUES ($1, $2, $3, $4) RETURNING *',
        [title, content, author_id, published ?? false]
      );
      return rows[0];
    },
    async update(id, { title, content, author_id, published }) {
      const { rows } = await pool.query(
        `UPDATE posts SET title = $1, content = $2, author_id = $3,
         published = COALESCE($4, published) WHERE id = $5 RETURNING *`,
        [title, content, author_id, published, id]
      );
      return rows[0];
    },
    async remove(id) {
      const { rowCount } = await pool.query('DELETE FROM posts WHERE id = $1', [id]);
      return rowCount > 0;
    }
  };
}

module.exports = postsService;
