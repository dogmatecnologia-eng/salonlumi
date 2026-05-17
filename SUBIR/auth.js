'use strict';
const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const { query } = require('./db');
const { signToken, authMiddleware } = require('./middleware/auth');

// POST /auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ error: 'Usuario y contraseña requeridos' });

    const [user] = await query(
      'SELECT * FROM users WHERE (username=? OR email=?) AND active=1 LIMIT 1',
      [username, username]
    );
    if (!user) return res.status(401).json({ error: 'Credenciales incorrectas' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: 'Credenciales incorrectas' });

    const token = signToken({ id: user.id, username: user.username, role: user.role });
    res.json({ token, user: { id: user.id, username: user.username, email: user.email, role: user.role } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error interno' });
  }
});

// GET /auth/me  (requiere token)
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const [user] = await query('SELECT id, username, email, role FROM users WHERE id=?', [req.user.id]);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Error interno' });
  }
});

// PUT /auth/password  (cambiar contraseña)
router.put('/password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6)
      return res.status(400).json({ error: 'Datos inválidos (mínimo 6 caracteres)' });

    const [user] = await query('SELECT * FROM users WHERE id=?', [req.user.id]);
    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) return res.status(401).json({ error: 'Contraseña actual incorrecta' });

    const hash = await bcrypt.hash(newPassword, 12);
    await query('UPDATE users SET password=? WHERE id=?', [hash, req.user.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Error interno' });
  }
});

module.exports = router;
