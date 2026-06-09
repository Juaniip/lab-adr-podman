const http = require('http');
const { Client } = require('pg');

const PORT = 3000;
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_USER = process.env.DB_USER || 'postgres';
const DB_PASS = process.env.DB_PASS || 'pass';
const DB_NAME = process.env.DB_NAME || 'postgres';

// Conectar a PostgreSQL y crear la tabla si no existe
async function initDB() {
  const client = new Client({ host: DB_HOST, user: DB_USER, password: DB_PASS, database: DB_NAME });
  await client.connect();
  await client.query(`
    CREATE TABLE IF NOT EXISTS empleados (
      id SERIAL PRIMARY KEY,
      nombre TEXT NOT NULL,
      fecha TIMESTAMP DEFAULT NOW()
    )
  `);
  await client.end();
  console.log('DB lista');
}

// Manejar cada request
async function handler(req, res) {
  // CORS — permite que el dashboard (en otro puerto) haga fetch
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204); res.end(); return;
  }

  // POST /empleados — registrar un empleado
  if (req.method === 'POST' && req.url === '/empleados') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', async () => {
      try {
        const { nombre } = JSON.parse(body);
        if (!nombre || !nombre.trim()) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Nombre requerido' }));
          return;
        }
        const client = new Client({ host: DB_HOST, user: DB_USER, password: DB_PASS, database: DB_NAME });
        await client.connect();
        const result = await client.query(
          'INSERT INTO empleados (nombre) VALUES ($1) RETURNING *',
          [nombre.trim()]
        );
        await client.end();
        res.writeHead(201, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result.rows[0]));
      } catch (err) {
        console.error(err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Error al guardar' }));
      }
    });
    return;
  }

  // GET /empleados — listar todos
  if (req.method === 'GET' && req.url === '/empleados') {
    try {
      const client = new Client({ host: DB_HOST, user: DB_USER, password: DB_PASS, database: DB_NAME });
      await client.connect();
      const result = await client.query('SELECT * FROM empleados ORDER BY fecha DESC');
      await client.end();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result.rows));
    } catch (err) {
      console.error(err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Error al consultar' }));
    }
    return;
  }

  // GET /health — healthcheck
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }

  res.writeHead(404); res.end('Not found');
}

initDB().then(() => {
  http.createServer(handler).listen(PORT, () => {
    console.log(`API corriendo en puerto ${PORT}`);
  });
}).catch(err => {
  console.error('Error iniciando DB:', err);
  process.exit(1);
});
