'use strict';
const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { query } = require('./db');

const addMin = (t, m) => {
  const [h, min] = t.split(':').map(Number);
  const tot = h * 60 + min + m;
  return `${String(Math.floor(tot / 60)).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`;
};

// Servicios activos (para página de booking público)
router.get('/services', async (_, res) => {
  res.json(await query('SELECT id, name, category, duration, price FROM services WHERE active=1 ORDER BY category, name'));
});

// Empleados activos (para selección en booking)
router.get('/employees', async (_, res) => {
  res.json(await query('SELECT id, name, role, color FROM employees WHERE active=1 ORDER BY name'));
});

// Disponibilidad: devuelve horario y citas existentes para fecha+empleado
router.get('/availability', async (req, res) => {
  const { date, employeeId } = req.query;
  if (!date || !employeeId) return res.status(400).json({ error: 'Faltan parámetros' });

  // Obtener horario del día (por nombre del día)
  const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const dayName  = dayNames[new Date(date + 'T12:00').getDay()];
  const [schedule] = await query(
    'SELECT * FROM schedules WHERE employee_id=? AND day=? AND active=1',
    [employeeId, dayName]
  );

  const appointments = await query(
    'SELECT start_time, end_time FROM appointments WHERE employee_id=? AND date=? AND status!="cancelled"',
    [employeeId, date]
  );

  res.json({ schedule, appointments, dayName });
});

// Crear reserva pública (sin autenticación)
router.post('/book', async (req, res) => {
  const { client_name, client_phone, employee_id, service_id, date, start_time, notes } = req.body;
  if (!client_name || !client_phone || !employee_id || !service_id || !date || !start_time)
    return res.status(400).json({ error: 'Todos los campos son requeridos' });

  // Verificar que no haya conflicto
  const conflicts = await query(
    `SELECT id FROM appointments
     WHERE employee_id=? AND date=? AND status!='cancelled'
     AND start_time < ? AND end_time > ?`,
    [employee_id, date, start_time, start_time]
  );
  if (conflicts.length) return res.status(409).json({ error: 'Esa hora ya no está disponible' });

  const [svc] = await query('SELECT * FROM services WHERE id=?', [service_id]);
  const id      = uuidv4();
  const end_time = svc ? addMin(start_time, svc.duration) : addMin(start_time, 60);

  await query(
    `INSERT INTO appointments
     (id,client_name,client_phone,employee_id,service_id,date,start_time,end_time,status,notes,price,paid,source)
     VALUES (?,?,?,?,?,?,?,?,'pending',?,?,0,'online')`,
    [id, client_name, client_phone, employee_id, service_id, date, start_time, end_time, notes || '', svc?.price || 0]
  );

  res.status(201).json({ ok: true, id, message: '¡Reserva registrada! Te contactaremos para confirmar.' });
});

module.exports = router;
