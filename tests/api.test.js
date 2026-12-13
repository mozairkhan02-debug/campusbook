const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');

let server, base, adminToken, studentToken, otherToken;

async function call(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null };
}

const inHours = (h) => new Date(Date.now() + h * 36e5).toISOString();

before(async () => {
  const app = createApp(':memory:');
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
  adminToken = (await call('/api/auth/login', { method: 'POST', body: { email: 'admin@campus.edu', password: 'admin123' } })).data.token;
  studentToken = (await call('/api/auth/register', { method: 'POST', body: { name: 'Ali', email: 'ali@x.com', password: 'secret1' } })).data.token;
  otherToken = (await call('/api/auth/register', { method: 'POST', body: { name: 'Sara', email: 'sara@x.com', password: 'secret1' } })).data.token;
});
after(() => server.close());

test('register rejects weak input and duplicate email', async () => {
  assert.strictEqual((await call('/api/auth/register', { method: 'POST', body: { name: 'A', email: 'bad', password: '123' } })).status, 400);
  assert.strictEqual((await call('/api/auth/register', { method: 'POST', body: { name: 'Ali', email: 'ali@x.com', password: 'secret1' } })).status, 409);
});

test('login fails with wrong password', async () => {
  assert.strictEqual((await call('/api/auth/login', { method: 'POST', body: { email: 'ali@x.com', password: 'nope' } })).status, 401);
});

test('rooms require login and support filters', async () => {
  assert.strictEqual((await call('/api/rooms')).status, 401);
  const labs = await call('/api/rooms?type=lab', { token: studentToken });
  assert.strictEqual(labs.status, 200);
  assert.ok(labs.data.length >= 2 && labs.data.every((r) => r.type === 'lab'));
});

test('only admin can add rooms', async () => {
  const body = { name: 'Room B-1', type: 'classroom', capacity: 20 };
  assert.strictEqual((await call('/api/rooms', { method: 'POST', body, token: studentToken })).status, 403);
  assert.strictEqual((await call('/api/rooms', { method: 'POST', body, token: adminToken })).status, 201);
  assert.strictEqual((await call('/api/rooms', { method: 'POST', body, token: adminToken })).status, 409);
});

test('booking: success, overlap rejected, adjacent allowed', async () => {
  const b = (start, end, token = studentToken) => call('/api/bookings', { method: 'POST', token, body: { roomId: 1, title: 'Study', start: inHours(start), end: inHours(end) } });
  assert.strictEqual((await b(24, 26)).status, 201);
  assert.strictEqual((await b(25, 27, otherToken)).status, 409);   // overlaps
  assert.strictEqual((await b(23, 25, otherToken)).status, 409);   // overlaps start
  assert.strictEqual((await b(26, 27, otherToken)).status, 201);   // touches end, allowed
});

test('booking validation: past, reversed, too long', async () => {
  const post = (start, end) => call('/api/bookings', { method: 'POST', token: studentToken, body: { roomId: 2, title: 'X', start, end } });
  assert.strictEqual((await post(inHours(-3), inHours(-2))).status, 400);
  assert.strictEqual((await post(inHours(5), inHours(4))).status, 400);
  assert.strictEqual((await post(inHours(50), inHours(55))).status, 400);
});

test('cancel: owner and admin yes, other student no', async () => {
  const made = await call('/api/bookings', { method: 'POST', token: studentToken, body: { roomId: 3, title: 'Lab', start: inHours(72), end: inHours(73) } });
  const id = made.data.id;
  assert.strictEqual((await call('/api/bookings/' + id, { method: 'DELETE', token: otherToken })).status, 403);
  assert.strictEqual((await call('/api/bookings/' + id, { method: 'DELETE', token: studentToken })).status, 204);
  const again = await call('/api/bookings', { method: 'POST', token: studentToken, body: { roomId: 3, title: 'Lab', start: inHours(72), end: inHours(73) } });
  assert.strictEqual((await call('/api/bookings/' + again.data.id, { method: 'DELETE', token: adminToken })).status, 204);
});
