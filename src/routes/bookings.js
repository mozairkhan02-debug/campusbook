const express = require('express');
const { requireAuth } = require('../auth');

const MAX_HOURS = 4;

function parse(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

module.exports = (db) => {
  const r = express.Router();
  r.use(requireAuth);

  // List bookings. Optional filters: roomId, date (YYYY-MM-DD), mine=1
  r.get('/', (req, res) => {
    const { roomId, date, mine } = req.query;
    let sql = `SELECT b.*, r.name AS room_name, u.name AS user_name
               FROM bookings b JOIN rooms r ON r.id=b.room_id JOIN users u ON u.id=b.user_id WHERE 1=1`;
    const args = [];
    if (roomId) { sql += ' AND b.room_id = ?'; args.push(roomId); }
    if (date) { sql += ' AND substr(b.start_time,1,10) = ?'; args.push(date); }
    if (mine) { sql += ' AND b.user_id = ?'; args.push(req.user.id); }
    res.json(db.prepare(sql + ' ORDER BY b.start_time').all(...args));
  });

  // Create booking. Rules: valid times, start < end, not in past, max 4 h, no overlap.
  r.post('/', (req, res) => {
    const { roomId, title, start, end } = req.body || {};
    const s = parse(start), e = parse(end);
    if (!roomId || !title || !s || !e) return res.status(400).json({ error: 'roomId, title, start and end (ISO) required' });
    if (e <= s) return res.status(400).json({ error: 'End must be after start' });
    if (s < new Date()) return res.status(400).json({ error: 'Cannot book in the past' });
    if ((e - s) / 36e5 > MAX_HOURS) return res.status(400).json({ error: `Max booking length is ${MAX_HOURS} hours` });
    if (!db.prepare('SELECT 1 FROM rooms WHERE id = ?').get(roomId)) return res.status(404).json({ error: 'Room not found' });

    const si = s.toISOString(), ei = e.toISOString();
    // Overlap rule: existing.start < new.end AND existing.end > new.start
    // Done in a transaction so two simultaneous requests cannot both pass the check.
    const create = db.transaction(() => {
      const clash = db.prepare(
        'SELECT 1 FROM bookings WHERE room_id = ? AND start_time < ? AND end_time > ?'
      ).get(roomId, ei, si);
      if (clash) return null;
      return db.prepare('INSERT INTO bookings (room_id,user_id,title,start_time,end_time) VALUES (?,?,?,?,?)')
        .run(roomId, req.user.id, String(title).trim(), si, ei).lastInsertRowid;
    });
    const id = create();
    if (!id) return res.status(409).json({ error: 'Room already booked for that time' });
    res.status(201).json({ id, roomId, title, start: si, end: ei });
  });

  r.delete('/:id', (req, res) => {
    const row = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Booking not found' });
    if (row.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'You can only cancel your own bookings' });
    }
    db.prepare('DELETE FROM bookings WHERE id = ?').run(row.id);
    res.status(204).end();
  });

  return r;
};
