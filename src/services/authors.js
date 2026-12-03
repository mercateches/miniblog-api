function authorsService(pool) {
  return {
    async list() {
      const { rows } = await pool.query('SELECT * FROM authors ORDER BY id');
      return rows;
    },
    async get(id) {
      const { rows } = await pool.query('SELECT * FROM authors WHERE id = $1', [id]);
      return rows[0];
    },
    async create({ name, email, bio }) {
      const { rows } = await pool.query(
        'INSERT INTO authors (name, email, bio) VALUES ($1, $2, $3) RETURNING *',
        [name, email, bio]
      );
      return rows[0];
    },
    async update(id, { name, email, bio }) {
      const { rows } = await pool.query(
        'UPDATE authors SET name = $1, email = $2, bio = $3 WHERE id = $4 RETURNING *',
        [name, email, bio, id]
      );
      return rows[0];
    },
    async remove(id) {
      const { rowCount } = await pool.query('DELETE FROM authors WHERE id = $1', [id]);
      return rowCount > 0;
    }
  };
}

module.exports = authorsService;
