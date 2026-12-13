const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

function openDb(file = process.env.DB_FILE || 'campusbook.db') {
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student','admin'))
    );
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL CHECK (type IN ('classroom','lab','seminar')),
      capacity INTEGER NOT NULL CHECK (capacity > 0)
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_bookings_room_time ON bookings(room_id, start_time, end_time);
  `);

  seed(db);
  return db;
}

function seed(db) {
  if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n === 0) {
    db.prepare('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)')
      .run('Admin', 'admin@campus.edu', bcrypt.hashSync('admin123', 10), 'admin');
  }
  if (db.prepare('SELECT COUNT(*) AS n FROM rooms').get().n === 0) {
    const ins = db.prepare('INSERT INTO rooms (name,type,capacity) VALUES (?,?,?)');
    ins.run('Room A-101', 'classroom', 60);
    ins.run('Room A-102', 'classroom', 40);
    ins.run('Computer Lab 1', 'lab', 30);
    ins.run('Electronics Lab', 'lab', 25);
    ins.run('Seminar Hall', 'seminar', 120);
  }
}

module.exports = { openDb };
