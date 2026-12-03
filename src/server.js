const createApp = require('./app');
const createPool = require('./db');

const port = Number(process.env.PORT ?? 3000);
const pool = createPool(process.env.DATABASE_URL);
const server = createApp(pool).listen(port, '0.0.0.0', () => {
  console.log(`MiniBlog escuchando en el puerto ${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(async () => {
    await pool.end();
  }));
}
