const path = require('path');
const express = require('express');
const { openDb } = require('./db');

function createApp(dbFile) {
  const db = openDb(dbFile);
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.use('/api/auth', require('./routes/auth')(db));
  app.use('/api/rooms', require('./routes/rooms')(db));
  app.use('/api/bookings', require('./routes/bookings')(db));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  });
  app.db = db;
  return app;
}

module.exports = { createApp };
