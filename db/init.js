const { readFile } = require('node:fs/promises');
const path = require('node:path');
const createPool = require('../src/db');

async function initialize() {
  const setup = await readFile(path.join(__dirname, 'setup.sql'), 'utf8');
  const seed = await readFile(path.join(__dirname, 'seed.sql'), 'utf8');
  const pool = createPool(process.env.DATABASE_URL);

  try {
    const client = await pool.connect();
    try {
      // Serializa inicializaciones simultáneas de MiniBlog en la misma base.
      await client.query('SELECT pg_advisory_lock(79382401)');
      await client.query(setup);
      await client.query(seed);
      console.log('Esquema y datos iniciales de MiniBlog listos');
    } finally {
      // Cerrar esta conexión libera el lock incluso si algún script falla.
      client.release(true);
    }
  } finally {
    await pool.end();
  }
}

initialize().catch((error) => {
  console.error('No se pudo inicializar PostgreSQL:', error.code ?? error.message);
  process.exitCode = 1;
});
