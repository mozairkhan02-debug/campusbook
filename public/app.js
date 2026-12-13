// CampusBook front end. All server text is written with textContent (no innerHTML) to avoid XSS.
const $ = (id) => document.getElementById(id);
let token = localStorage.getItem('token');
let user = JSON.parse(localStorage.getItem('user') || 'null');
let registering = false;

function say(text, kind = '') { const m = $('msg'); m.textContent = text; m.className = kind; }

async function api(path, options = {}) {
  const res = await fetch('/api' + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) { logout(); }
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

const fmt = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

function show() {
  const loggedIn = Boolean(token && user);
  $('auth').hidden = loggedIn;
  $('app').hidden = !loggedIn;
  $('userbar').hidden = !loggedIn;
  if (loggedIn) {
    $('whoami').textContent = `${user.name} (${user.role})`;
    $('admin-card').hidden = user.role !== 'admin';
    loadAll();
  }
}

function logout() {
  token = null; user = null;
  localStorage.removeItem('token'); localStorage.removeItem('user');
  show();
}

async function submitAuth() {
  try {
    const body = { email: $('email').value, password: $('password').value };
    if (registering) body.name = $('name').value;
    const data = await api(registering ? '/auth/register' : '/auth/login', { method: 'POST', body });
    token = data.token; user = data.user;
    localStorage.setItem('token', token); localStorage.setItem('user', JSON.stringify(user));
    say('');
    show();
  } catch (e) { say(e.message, 'err'); }
}

function row(text, onCancel) {
  const li = document.createElement('li');
  const span = document.createElement('span');
  span.textContent = text;
  li.append(span);
  if (onCancel) {
    const b = document.createElement('button');
    b.className = 'danger'; b.textContent = 'Cancel'; b.onclick = onCancel;
    li.append(b);
  }
  return li;
}

async function loadRooms() {
  const rooms = await api('/rooms');
  const sel = $('room'); sel.replaceChildren();
  rooms.forEach((r) => {
    const o = document.createElement('option');
    o.value = r.id; o.textContent = `${r.name} (${r.type}, ${r.capacity} seats)`;
    sel.append(o);
  });
}

async function loadLists() {
  const mine = await api('/bookings?mine=1');
  const myList = $('my-list'); myList.replaceChildren();
  if (!mine.length) myList.append(row('No bookings yet.'));
  mine.forEach((b) => myList.append(row(`${b.room_name}: ${b.title}, ${fmt(b.start_time)} to ${fmt(b.end_time)}`, () => cancel(b.id))));

  const date = $('filter-date').value;
  const day = await api('/bookings' + (date ? `?date=${date}` : ''));
  const dayList = $('day-list'); dayList.replaceChildren();
  if (!day.length) dayList.append(row('Nothing booked.'));
  day.forEach((b) => dayList.append(row(`${b.room_name}: ${b.title} (${b.user_name}), ${fmt(b.start_time)} to ${fmt(b.end_time)}`)));
}

async function loadAll() {
  try { await loadRooms(); await loadLists(); } catch (e) { say(e.message, 'err'); }
}

async function book() {
  try {
    const start = $('start').value, end = $('end').value;
    if (!start || !end) throw new Error('Choose start and end time');
    await api('/bookings', { method: 'POST', body: {
      roomId: Number($('room').value), title: $('title').value,
      start: new Date(start).toISOString(), end: new Date(end).toISOString(),
    } });
    say('Room booked.', 'ok');
    loadLists();
  } catch (e) { say(e.message, 'err'); }
}

async function cancel(id) {
  try { await api('/bookings/' + id, { method: 'DELETE' }); say('Booking cancelled.', 'ok'); loadLists(); }
  catch (e) { say(e.message, 'err'); }
}

async function addRoom() {
  try {
    await api('/rooms', { method: 'POST', body: {
      name: $('room-name').value, type: $('room-type').value, capacity: Number($('room-cap').value),
    } });
    say('Room added.', 'ok'); $('room-name').value = ''; $('room-cap').value = '';
    loadRooms();
  } catch (e) { say(e.message, 'err'); }
}

$('auth-submit').onclick = submitAuth;
$('auth-toggle').onclick = () => {
  registering = !registering;
  $('auth-title').textContent = registering ? 'Register' : 'Log in';
  $('auth-submit').textContent = registering ? 'Register' : 'Log in';
  $('auth-toggle').textContent = registering ? 'Have an account? Log in' : 'Need an account? Register';
  $('name-row').hidden = !registering;
  say('');
};
$('logout').onclick = logout;
$('book').onclick = book;
$('room-add').onclick = addRoom;
$('filter-date').onchange = loadLists;
$('filter-date').value = new Date().toISOString().slice(0, 10);
show();
