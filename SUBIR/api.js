'use strict';
const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { query } = require('./db');

// ── helpers ───────────────────────────────────
const addCash = (type, amount, description, category, employeeId = null) =>
  query(
    'INSERT INTO cash_movements (id,type,amount,description,category,employee_id) VALUES (?,?,?,?,?,?)',
    [uuidv4(), type, amount, description, category, employeeId]
  );

const addMin = (t, m) => {
  const [h, min] = t.split(':').map(Number);
  const tot = h * 60 + min + m;
  return `${String(Math.floor(tot / 60)).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`;
};

const normalizeDate = (d) => {
  if (!d) return d;
  // If it's a Date object
  if (d instanceof Date) return d.toISOString().slice(0,10);
  // If it's an ISO datetime string, take date part
  if (typeof d === 'string' && d.includes('T')) return d.split('T')[0];
  // If it's already YYYY-MM-DD or other string, try to substring first 10 chars
  if (typeof d === 'string' && d.length >= 10) return d.slice(0,10);
  return d;
};

/* ══════════ EMPLOYEES ══════════ */
router.get('/employees', async (_, res) => {
  res.json(await query('SELECT * FROM employees ORDER BY name'));
});

router.post('/employees', async (req, res) => {
  const id = uuidv4();
  const { name, role, color = '#f43f5e', phone = '' } = req.body;
  if (!name) return res.status(400).json({ error: 'Nombre requerido' });
  await query('INSERT INTO employees (id,name,role,color,phone) VALUES (?,?,?,?,?)', [id, name, role, color, phone]);
  const [emp] = await query('SELECT * FROM employees WHERE id=?', [id]);
  res.status(201).json(emp);
});

router.put('/employees/:id', async (req, res) => {
  const { name, role, color, phone, active } = req.body;
  await query('UPDATE employees SET name=?,role=?,color=?,phone=?,active=? WHERE id=?',
    [name, role, color, phone, active ?? 1, req.params.id]);
  const [emp] = await query('SELECT * FROM employees WHERE id=?', [req.params.id]);
  res.json(emp);
});

router.delete('/employees/:id', async (req, res) => {
  await query('UPDATE employees SET active=0 WHERE id=?', [req.params.id]);
  res.json({ ok: true });
});

/* ══════════ SERVICES ══════════ */
router.get('/services', async (_, res) => {
  res.json(await query('SELECT * FROM services WHERE active=1 ORDER BY category,name'));
});

router.post('/services', async (req, res) => {
  const id = uuidv4();
  const { name, category, duration = 60, price, employee_percent = 40 } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Nombre y precio requeridos' });
  await query('INSERT INTO services (id,name,category,duration,price,employee_percent) VALUES (?,?,?,?,?,?)',
    [id, name, category, duration, price, employee_percent]);
  const [svc] = await query('SELECT * FROM services WHERE id=?', [id]);
  res.status(201).json(svc);
});

router.put('/services/:id', async (req, res) => {
  const { name, category, duration, price, employee_percent } = req.body;
  await query('UPDATE services SET name=?,category=?,duration=?,price=?,employee_percent=? WHERE id=?',
    [name, category, duration, price, employee_percent, req.params.id]);
  const [svc] = await query('SELECT * FROM services WHERE id=?', [req.params.id]);
  res.json(svc);
});

router.delete('/services/:id', async (req, res) => {
  await query('UPDATE services SET active=0 WHERE id=?', [req.params.id]);
  res.json({ ok: true });
});

/* ══════════ APPOINTMENTS ══════════ */
router.get('/appointments', async (req, res) => {
  let sql = 'SELECT * FROM appointments WHERE 1=1';
  const p = [];
  if (req.query.date)       { sql += ' AND date=?';        p.push(req.query.date); }
  if (req.query.employeeId) { sql += ' AND employee_id=?'; p.push(req.query.employeeId); }
  if (req.query.status)     { sql += ' AND status=?';      p.push(req.query.status); }
  sql += ' ORDER BY date, start_time';
  res.json(await query(sql, p));
});

router.post('/appointments', async (req, res) => {
  const id = uuidv4();
    const { client_name, client_phone, employee_id, service_id, date: dateRaw,
      start_time, end_time, status = 'pending', notes, price = 0,
      paid = false, source = 'admin' } = req.body;
    const date = normalizeDate(dateRaw);
  if (!client_name || !date || !start_time)
    return res.status(400).json({ error: 'Datos requeridos incompletos' });

  const [svc] = await query('SELECT * FROM services WHERE id=?', [service_id]);
  const finalEnd = end_time || (svc ? addMin(start_time, svc.duration) : addMin(start_time, 60));

  await query(`INSERT INTO appointments
    (id,client_name,client_phone,employee_id,service_id,date,start_time,end_time,status,notes,price,paid,source)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [id, client_name, client_phone, employee_id, service_id, date, start_time, finalEnd,
     status, notes, price, paid ? 1 : 0, source]);

  if (paid && price > 0)
    await addCash('income', price, `${svc?.name || 'Servicio'} - ${client_name}`, 'Servicio', employee_id);

  const [appt] = await query('SELECT * FROM appointments WHERE id=?', [id]);
  res.status(201).json(appt);
});

router.put('/appointments/:id', async (req, res) => {
  const [prev] = await query('SELECT * FROM appointments WHERE id=?', [req.params.id]);
  if (!prev) return res.status(404).json({ error: 'Cita no encontrada' });

    const { client_name, client_phone, employee_id, service_id, date: dateRaw, start_time,
      end_time, status, notes, price, paid } = req.body;
    const date = normalizeDate(dateRaw) || prev.date;

  const [svc] = await query('SELECT * FROM services WHERE id=?', [service_id || prev.service_id]);
  const finalEnd = end_time || (svc ? addMin(start_time || prev.start_time, svc.duration) : prev.end_time);

  await query(`UPDATE appointments SET
    client_name=?,client_phone=?,employee_id=?,service_id=?,date=?,start_time=?,
    end_time=?,status=?,notes=?,price=?,paid=?
    WHERE id=?`,
    [client_name ?? prev.client_name, client_phone ?? prev.client_phone,
     employee_id ?? prev.employee_id, service_id ?? prev.service_id,
     date ?? prev.date, start_time ?? prev.start_time, finalEnd,
     status ?? prev.status, notes ?? prev.notes,
     price ?? prev.price, paid !== undefined ? (paid ? 1 : 0) : prev.paid,
     req.params.id]);

  // Auto-cash when marking paid
  if (!prev.paid && paid) {
    const amt = price ?? prev.price ?? 0;
    if (amt > 0)
      await addCash('income', amt, `${svc?.name || 'Servicio'} - ${prev.client_name}`, 'Servicio', prev.employee_id);
  }

  const [appt] = await query('SELECT * FROM appointments WHERE id=?', [req.params.id]);
  res.json(appt);
});

router.delete('/appointments/:id', async (req, res) => {
  await query('DELETE FROM appointments WHERE id=?', [req.params.id]);
  res.json({ ok: true });
});

/* ══════════ CASH ══════════ */
router.get('/cash', async (req, res) => {
  let sql = 'SELECT cm.*, e.name as employee_name FROM cash_movements cm LEFT JOIN employees e ON cm.employee_id=e.id WHERE 1=1';
  const p = [];
  if (req.query.from) { sql += ' AND cm.created_at>=?'; p.push(req.query.from); }
  if (req.query.to)   { sql += ' AND cm.created_at<=?'; p.push(req.query.to); }
  sql += ' ORDER BY cm.created_at DESC';
  res.json(await query(sql, p));
});

router.post('/cash', async (req, res) => {
  const id = uuidv4();
  const { type, amount, description, category, employee_id } = req.body;
  if (!amount || !type) return res.status(400).json({ error: 'Tipo y monto requeridos' });
  await query('INSERT INTO cash_movements (id,type,amount,description,category,employee_id) VALUES (?,?,?,?,?,?)',
    [id, type, amount, description, category, employee_id || null]);
  const [row] = await query('SELECT * FROM cash_movements WHERE id=?', [id]);
  res.status(201).json(row);
});

router.delete('/cash/:id', async (req, res) => {
  await query('DELETE FROM cash_movements WHERE id=?', [req.params.id]);
  res.json({ ok: true });
});

/* ══════════ EXPENSES ══════════ */
router.get('/expenses', async (_, res) => {
  res.json(await query(
    'SELECT ex.*, e.name as employee_name FROM expenses ex LEFT JOIN employees e ON ex.employee_id=e.id ORDER BY ex.created_at DESC'
  ));
});

router.post('/expenses', async (req, res) => {
  const id = uuidv4();
  const { description, category, amount, employee_id } = req.body;
  if (!description || !amount) return res.status(400).json({ error: 'Datos requeridos' });
  await query('INSERT INTO expenses (id,description,category,amount,employee_id) VALUES (?,?,?,?,?)',
    [id, description, category, amount, employee_id || null]);
  await addCash('expense', amount, description, category, employee_id || null);
  const [row] = await query('SELECT * FROM expenses WHERE id=?', [id]);
  res.status(201).json(row);
});

router.delete('/expenses/:id', async (req, res) => {
  await query('DELETE FROM expenses WHERE id=?', [req.params.id]);
  res.json({ ok: true });
});

/* ══════════ SCHEDULES ══════════ */
router.get('/schedules', async (_, res) => {
  res.json(await query('SELECT * FROM schedules ORDER BY employee_id, FIELD(day,"Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo")'));
});

router.post('/schedules', async (req, res) => {
  const { employee_id, day, start_time, end_time } = req.body;
  const [existing] = await query('SELECT id FROM schedules WHERE employee_id=? AND day=?', [employee_id, day]);
  if (existing) {
    await query('UPDATE schedules SET start_time=?,end_time=?,active=1 WHERE id=?', [start_time, end_time, existing.id]);
    const [row] = await query('SELECT * FROM schedules WHERE id=?', [existing.id]);
    return res.json(row);
  }
  const id = uuidv4();
  await query('INSERT INTO schedules (id,employee_id,day,start_time,end_time) VALUES (?,?,?,?,?)',
    [id, employee_id, day, start_time, end_time]);
  const [row] = await query('SELECT * FROM schedules WHERE id=?', [id]);
  res.status(201).json(row);
});

router.delete('/schedules/:id', async (req, res) => {
  await query('UPDATE schedules SET active=0 WHERE id=?', [req.params.id]);
  res.json({ ok: true });
});

/* ══════════ STATS ══════════ */
router.get('/stats', async (_, res) => {
  const today = new Date().toISOString().split('T')[0];

  const [[totals]] = await Promise.all([
    query(`SELECT
      SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) as total_income,
      SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) as total_expense,
      SUM(CASE WHEN type='income'  AND DATE(created_at)=? THEN amount ELSE 0 END) as today_income,
      SUM(CASE WHEN type='expense' AND DATE(created_at)=? THEN amount ELSE 0 END) as today_expense
      FROM cash_movements`, [today, today])
  ]);

  const apptStats = await query(`SELECT
    COUNT(*) as total,
    SUM(status='pending')   as pending,
    SUM(status='confirmed') as confirmed,
    SUM(status='completed') as completed
    FROM appointments WHERE date=?`, [today]);
  const at = apptStats[0] || {};

  const empStats = await query(`
    SELECT e.id, e.name, e.role, e.color,
      COUNT(a.id)  as service_count,
      SUM(CASE WHEN a.paid=1 AND a.status='completed' THEN a.price * s.employee_percent / 100 ELSE 0 END) as earnings,
      SUM(CASE WHEN a.paid=1 AND a.status='completed' THEN a.price * (100-s.employee_percent) / 100 ELSE 0 END) as biz_share
    FROM employees e
    LEFT JOIN appointments a ON a.employee_id=e.id AND a.status='completed' AND a.paid=1
    LEFT JOIN services s ON s.id=a.service_id
    WHERE e.active=1
    GROUP BY e.id, e.name, e.role, e.color
    ORDER BY earnings DESC`);

  res.json({
    today_income:  totals.today_income  || 0,
    today_expense: totals.today_expense || 0,
    today_net:    (totals.today_income  || 0) - (totals.today_expense || 0),
    total_income:  totals.total_income  || 0,
    total_expense: totals.total_expense || 0,
    total_net:    (totals.total_income  || 0) - (totals.total_expense || 0),
    today_appointments: Number(at.total    || 0),
    pending_today:      Number(at.pending  || 0),
    confirmed_today:    Number(at.confirmed|| 0),
    completed_today:    Number(at.completed|| 0),
    employee_stats: empStats
  });
});

/* ══════════ INVENTORY ══════════ */
router.get('/inventory', async (_, res) => {
  res.json(await query('SELECT * FROM inventory WHERE active=1 ORDER BY name'));
});

router.post('/inventory', async (req, res) => {
  const id = uuidv4();
  const { name, sku = null, category = null, quantity = 0, unit_cost = 0, price = 0 } = req.body;
  if (!name) return res.status(400).json({ error: 'Nombre del producto requerido' });
  await query('INSERT INTO inventory (id,name,sku,category,quantity,unit_cost,price) VALUES (?,?,?,?,?,?,?)',
    [id, name, sku, category, quantity, unit_cost, price]);
  const [row] = await query('SELECT * FROM inventory WHERE id=?', [id]);
  res.status(201).json(row);
});

router.put('/inventory/:id', async (req, res) => {
  const { name, sku, category, quantity, unit_cost, price, active } = req.body;
  await query('UPDATE inventory SET name=?,sku=?,category=?,quantity=?,unit_cost=?,price=?,active=? WHERE id=?',
    [name, sku, category, quantity, unit_cost, price, active ?? 1, req.params.id]);
  const [row] = await query('SELECT * FROM inventory WHERE id=?', [req.params.id]);
  res.json(row);
});

router.delete('/inventory/:id', async (req, res) => {
  await query('UPDATE inventory SET active=0 WHERE id=?', [req.params.id]);
  res.json({ ok: true });
});

// VENDER INVENTARIO: descontar stock y registrar ingreso
router.post('/inventory/sell', async (req, res) => {
  try {
    const { inventory_id, quantity = 1, employee_id = null } = req.body;
    if (!inventory_id || quantity <= 0) return res.status(400).json({ error: 'Datos inválidos' });

    const [item] = await query('SELECT * FROM inventory WHERE id=? AND active=1', [inventory_id]);
    if (!item) return res.status(404).json({ error: 'Producto no encontrado' });
    if (item.quantity < quantity) return res.status(400).json({ error: 'Stock insuficiente' });

    const newQty = item.quantity - quantity;
    await query('UPDATE inventory SET quantity=? WHERE id=?', [newQty, inventory_id]);

    const amount = Number(item.price || 0) * Number(quantity);
    // registrar ingreso en cash_movements
    await addCash('income', amount, `Venta: ${item.name} x${quantity}`, 'Venta', employee_id || null);

    const [updated] = await query('SELECT * FROM inventory WHERE id=?', [inventory_id]);
    res.json({ ok: true, item: updated, sold: { quantity, amount } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al registrar venta' });
  }
});

/* ══════════ REPORTS: PAYMENTS POR SEMANA/MES ══════════ */
const toYMD = d => d.toISOString().split('T')[0];

router.get('/reports/payments', async (req, res) => {
  const period = req.query.period || 'month'; // 'week' or 'month'
  const dateStr = req.query.date || new Date().toISOString().slice(0,10);
  let start, end;
  try {
    if (period === 'week') {
      const d = new Date(dateStr);
      const day = d.getDay();
      const diffToMonday = (day + 6) % 7; // Monday as start
      const monday = new Date(d);
      monday.setDate(d.getDate() - diffToMonday);
      monday.setHours(0,0,0,0);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      start = toYMD(monday);
      end = toYMD(sunday);
    } else {
      // month
      const parts = (dateStr.length >= 7 ? dateStr.slice(0,7) : dateStr).split('-');
      const y = Number(parts[0]), m = Number(parts[1]) || (new Date().getMonth()+1);
      const first = new Date(y, m-1, 1);
      const last = new Date(y, m, 0);
      start = toYMD(first);
      end = toYMD(last);
    }

    const rows = await query(`
      SELECT e.id, e.name,
        COALESCE(SUM(CASE WHEN a.paid=1 AND a.status='completed' THEN a.price * s.employee_percent / 100 ELSE 0 END),0) as earnings,
        COUNT(a.id) as services_count
      FROM employees e
      LEFT JOIN appointments a ON a.employee_id=e.id AND a.status='completed' AND a.paid=1 AND a.date BETWEEN ? AND ?
      LEFT JOIN services s ON s.id=a.service_id
      WHERE e.active=1
      GROUP BY e.id, e.name
      ORDER BY earnings DESC
    `, [start, end]);

    res.json({ period, start, end, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error generando el informe' });
  }
});

module.exports = router;
