const express = require('express');
const { requireAuth, requireAdmin } = require('../auth');

const TYPES = ['classroom', 'lab', 'seminar'];

module.exports = (db) => {
  const r = express.Router();

  r.get('/', requireAuth, (req, res) => {
    const { type, minCapacity } = req.query;
    let sql = 'SELECT * FROM rooms WHERE 1=1';
    const args = [];
    if (type) { sql += ' AND type = ?'; args.push(type); }
    if (minCapacity) { sql += ' AND capacity >= ?'; args.push(Number(minCapacity) || 0); }
    res.json(db.prepare(sql + ' ORDER BY name').all(...args));
  });

  r.post('/', requireAuth, requireAdmin, (req, res) => {
    const { name, type, capacity } = req.body || {};
    if (!name || !TYPES.includes(type) || !Number.isInteger(capacity) || capacity < 1) {
      return res.status(400).json({ error: 'name, type (classroom|lab|seminar) and positive integer capacity required' });
    }
    try {
      const info = db.prepare('INSERT INTO rooms (name,type,capacity) VALUES (?,?,?)').run(name.trim(), type, capacity);
      res.status(201).json({ id: info.lastInsertRowid, name: name.trim(), type, capacity });
    } catch {
      res.status(409).json({ error: 'Room name already exists' });
    }
  });

  r.delete('/:id', requireAuth, requireAdmin, (req, res) => {
    const info = db.prepare('DELETE FROM rooms WHERE id = ?').run(req.params.id);
    if (!info.changes) return res.status(404).json({ error: 'Room not found' });
    res.status(204).end();
  });

  return r;
};
