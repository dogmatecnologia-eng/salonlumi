'use strict';
const mysql = require('mysql2/promise');

let pool;

function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host:               process.env.DB_HOST     || 'localhost',
      port:         Number(process.env.DB_PORT)   || 3306,
      user:               process.env.DB_USER     || 'root',
      password:           process.env.DB_PASS     || '',
      database:           process.env.DB_NAME     || 'salon_db',
      waitForConnections: true,
      connectionLimit:    10,
      timezone:           '-05:00',           // Colombia (UTC-5)
      decimalNumbers:     true,               // DECIMAL → number JS
    });
  }
  return pool;
}

// Wrapper conveniente
async function query(sql, params = []) {
  const [rows] = await getPool().execute(sql, params);
  return rows;
}

async function testConnection() {
  try {
    await query('SELECT 1');
    console.log('✅ MySQL conectado correctamente');
    return true;
  } catch (err) {
    console.error('❌ Error de conexión MySQL:', err.message);
    return false;
  }
}

module.exports = { query, getPool, testConnection };
