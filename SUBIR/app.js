'use strict';
require('dotenv').config();
const express     = require('express');
const cors        = require('cors');
const compression = require('compression');
const helmet      = require('helmet');
const path        = require('path');
const { testConnection } = require('./db');
const { authMiddleware } = require('./middleware/auth');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h', etag: true }));

app.use('/auth',       require('./routes/auth'));
app.use('/api/public', require('./routes/public'));
app.use('/api',        authMiddleware, require('./routes/api'));

app.get('/health', (_, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.get('/login',   (_, res) => res.sendFile(path.join(__dirname, 'public', 'login.html')));
app.get('/reservar',(_, res) => res.sendFile(path.join(__dirname, 'public', 'booking.html')));
app.get('/booking', (_, res) => res.sendFile(path.join(__dirname, 'public', 'booking.html')));
app.get('/cita',    (_, res) => res.sendFile(path.join(__dirname, 'public', 'booking.html')));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/auth'))
    return res.status(404).json({ error: 'Not found' });
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

async function start() {
  await testConnection();
  app.listen(PORT, () => {
    console.log(`\n✿  SalonGest v3 — http://localhost:${PORT}`);
    console.log(`   Reservas: http://localhost:${PORT}/reservar\n`);
  });
}
start();
module.exports = app;
