const express = require('express');
const bcrypt = require('bcryptjs');
const { sign, requireAuth } = require('../auth');

module.exports = (db) => {
  const r = express.Router();
  const emailOk = (e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  r.post('/register', (req, res) => {
    const { name, email, password } = req.body || {};
    if (!name || !emailOk(email) || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Name, valid email and password (min 6 chars) required' });
    }
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email.toLowerCase())) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    const info = db.prepare('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)')
      .run(name.trim(), email.toLowerCase(), bcrypt.hashSync(password, 10));
    const user = { id: info.lastInsertRowid, name: name.trim(), role: 'student' };
    res.status(201).json({ token: sign(user), user });
  });

  r.post('/login', (req, res) => {
    const { email, password } = req.body || {};
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').toLowerCase());
    if (!row || !bcrypt.compareSync(String(password || ''), row.password_hash)) {
      return res.status(401).json({ error: 'Wrong email or password' });
    }
    const user = { id: row.id, name: row.name, role: row.role };
    res.json({ token: sign(user), user });
  });

  r.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));
  return r;
};
