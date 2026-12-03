const { Pool } = require('pg');

function createPool(connectionString) {
  if (!connectionString) throw new Error('Falta configurar la URL de PostgreSQL');
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 5000 });
  pool.on('error', (error) => console.error('Conexión inactiva de PostgreSQL:', error.code));
  return pool;
}

module.exports = createPool;
