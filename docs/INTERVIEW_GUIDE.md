# CampusBook: Interview Guide

Ye guide Roman Urdu + English technical terms ma hai. Interview se pehle isay 2-3 bar parho aur **code kholo, har cheez apni ankhon se dekho**. Interviewer wohi poochta hai jo tumne samjha ho.

---

## 1. 30 second ka pitch (yaad kar lo)

**English:**
"CampusBook is a full-stack room booking system for a campus. Students register, log in, and book classrooms or labs. The server prevents double bookings by checking time overlaps inside a database transaction. It uses Node.js and Express for the API, SQLite for storage, JWT for login and bcrypt for password hashing. The front end is plain JavaScript. I wrote seven automated API tests for the main rules."

**Roman Urdu:** Ye ek campus ma rooms book karne ka web app hai. User login karta hai, room aur time chunta hai, aur server check karta hai ke us time par room khali hai ya nahi. Agar koi aur pehle se book hai to booking reject hoti hai.

**Rule:** pitch ke baad interviewer jo poochay us par jao. Sab kuch ek sath mat bolo.

---

## 2. Architecture (3 layers)

```
Browser (HTML/CSS/JS)  --JSON over HTTP-->  Express API  --SQL-->  SQLite file
```

- **Browser:** `public/` folder. Form dikhata hai, `fetch()` se API ko call karta hai.
- **API:** `src/` folder. Rules lagata hai (login check, overlap check) aur JSON wapas deta hai.
- **Database:** SQLite, 3 tables: `users`, `rooms`, `bookings`.

**Request ka safar (booking ki misal):**
1. User "Book" dabata hai. `public/app.js` ka `book()` function `POST /api/bookings` bhejta hai, header ma token ke sath.
2. Express `src/routes/bookings.js` ko request deta hai.
3. `requireAuth` middleware token verify karta hai. Galat ho to **401**.
4. Route input check karta hai (time valid, past nahi, 4 ghante se kam). Galat ho to **400**.
5. Transaction ke andar overlap query chalti hai. Clash ho to **409**.
6. Clash nahi to INSERT hota hai, **201** wapas jata hai.
7. Browser list dobara load karta hai.

Ye flow zubani yaad kar lo. Ye sab se common sawal hai: "Walk me through what happens when a user books a room."

---

## 3. Files ka naqsha (kaun si file kya karti hai)

| File | Kaam |
|---|---|
| `server.js` | Server start karta hai (sirf 4 lines) |
| `src/app.js` | Express app banata hai, routes jorta hai, error handler |
| `src/db.js` | Tables banata hai, pehli bar admin aur 5 rooms daalta hai |
| `src/auth.js` | Token banana (`sign`), token check (`requireAuth`), admin check (`requireAdmin`) |
| `src/routes/auth.js` | Register, login, me |
| `src/routes/rooms.js` | Rooms ki list (filter), add, delete |
| `src/routes/bookings.js` | **Sab se aham.** Booking rules aur cancel |
| `public/app.js` | Browser ka logic |
| `tests/api.test.js` | 7 tests |

---

## 4. Concepts jo tumhe samajhne hain (aasan zuban ma)

### REST API
URL ek cheez ko dikhata hai (`/api/bookings`), aur HTTP method batata hai kya karna hai: GET parho, POST banao, DELETE hatao.

### HTTP status codes (list yaad rakho)
| Code | Matlab | Project ma kahan |
|---|---|---|
| 200 / 201 / 204 | Theek / bana / theek lekin kuch wapas nahi | Har successful call |
| 400 | Galat input | Weak password, past booking |
| 401 | Login nahi / token galat | Token gayab |
| 403 | Login hai lekin ijazat nahi | Student ne admin kaam kiya |
| 404 | Cheez nahi mili | Room ya booking nahi |
| 409 | Conflict | Double booking, duplicate email |

### Password hashing (bcrypt)
Password kabhi plain text save nahi hota. bcrypt us ka hash banata hai (ek tarfa, wapas password nahi nikalta). Login par user ka password dobara hash kar ke match karte hain. Har hash ma random **salt** hota hai, to do users ka same password bhi alag hash deta hai.

### JWT (JSON Web Token)
Login ke baad server ek signed token deta hai jis ma `id`, `role`, `name` hai. Browser har request ma ye bhejta hai. Server sirf signature check karta hai, memory ma session nahi rakhta. Token 8 ghante ma expire hota hai. **Signature se pata chalta hai ke token kisi ne badla nahi**, lekin token ka content koi bhi parh sakta hai, is liye us ma password nahi daalte.

### Middleware
Ek function jo route se **pehle** chalta hai. `requireAuth` token check karta hai, `requireAdmin` role check karta hai. Agar theek na ho to request wahin rok deta hai.

### Database transaction
Kai SQL steps ko ek unit bana deta hai: ya sab hon ya koi nahi. Hum ne "check clash" aur "insert" ko ek transaction ma rakha.

### Index
`CREATE INDEX ... ON bookings(room_id, start_time, end_time)` overlap query ko tez karta hai, kyunke database sab rows nahi, sirf us room ki rows dekhta hai.

### XSS
Agar koi booking title ma `<script>...</script>` likh de aur hum use `innerHTML` se dikhayen to wo script chal jati. Humne `textContent` use kiya, to wo sirf text ki tarah dikhta hai.

---

## 5. Sab se aham logic: overlap check

```js
// src/routes/bookings.js
const clash = db.prepare(
  'SELECT 1 FROM bookings WHERE room_id = ? AND start_time < ? AND end_time > ?'
).get(roomId, ei, si);   // ei = new end, si = new start
```

**Rule:** do ranges clash karti hain jab **A.start < B.end** aur **A.end > B.start**.

**Misal (room same hai):**
- Maujood booking: 2:00 se 4:00
- Nayi 3:00 se 5:00: `2:00 < 5:00` aur `4:00 > 3:00` dono sach, to **clash**.
- Nayi 4:00 se 5:00: `2:00 < 5:00` sach lekin `4:00 > 4:00` jhoot, to **clash nahi**. Ye adjacent slot hai, allowed.

**Interviewer ye pooch sakta hai:** "Strings compare kyun theek hain?"
Jawab: Hum sab times `toISOString()` se UTC ma, ek jaisi shakl ma (`2026-12-13T09:00:00.000Z`) save karte hain. Is shakl ma string ka alphabet-order aur time ka order same hota hai.

---

## 6. Interview ke sawal aur jawab

### Basic

**Q: Ye project kya karta hai?**
A: Pitch (Section 1).

**Q: Tech stack kyun chuna?**
A: Node aur Express chhote aur common hain, dono side par JavaScript hai. SQLite ek file ma SQL database deta hai, alag server install nahi karna parta. Front end ma framework nahi rakha taake poora code samajhne ma aasan ho.

**Q: Database ke tables batao.**
A: `users` (email unique, role student ya admin), `rooms` (name unique, type, capacity), `bookings` (room_id, user_id, title, start_time, end_time). Bookings dono tables se foreign key se jurti hain, aur room ya user delete ho to unki bookings bhi delete hoti hain (cascade).

**Q: Student ya admin kaise alag hote hain?**
A: `users.role` column. Token ma role hota hai, aur `requireAdmin` middleware usay check karta hai.

### Security

**Q: Passwords kaise save hote hain?**
A: bcrypt hash ke sath salt ke sath. Plain password kabhi store ya log nahi hota.

**Q: Koi doosre ki booking cancel kar sakta hai?**
A: Nahi. DELETE route booking ka `user_id` token ke `id` se milata hai. Match na ho to 403. Admin ko ijazat hai.

**Q: SQL injection se kaise bachay?**
A: Saari queries ma `?` placeholders use kiye (prepared statements). User ka input kabhi SQL string ma jora nahi jata.

**Q: Token kahan save hota hai? Koi masla?**
A: `localStorage` ma. Masla ye hai ke agar koi XSS bug ho to script token chura sakti hai. Behtar tareeqa HttpOnly cookie hai. Maine XSS se bachne ke liye `textContent` use kiya, lekin cookie par jana future work hai.

**Q: Agar JWT_SECRET set na ho to?**
A: Code ma ek default `dev-secret-change-me` hai, jo sirf development ke liye hai. **Production ma ye khatarnak hai**, kyunke koi bhi us default se token bana sakta hai. Behtar ye hota ke secret na ho to server start hi na ho. Ye maine report ke limitations ma bhi likha hai.

### Concurrency (ye pasand ke sawal hain)

**Q: Do log ek hi waqt par same slot book karen to?**
A: Overlap check aur insert ek transaction ma hain. Is project ma ek Node process hai aur `better-sqlite3` synchronous hai, to ek request ka check aur insert beech ma doosri request ke bina poora hota hai.

**Q: Agar server kai processes ma chale to?**
A: SQLite ek hi file par write locks rakhta hai, lekin meri transaction "deferred" hai (pehle read, phir write). Kai processes ma aisi transaction `SQLITE_BUSY` error de sakti hai. Wahan do hal hain: `.immediate()` transaction use karna, ya PostgreSQL par jana jahan `EXCLUDE` constraint database level par overlap rok sakta hai. **Ye batana interviewer ko achha lagta hai ke tumhe apni limit pata hai.**

### Testing

**Q: Kya test kiya?**
A: 7 API tests: weak register aur duplicate email, wrong password, rooms ka login aur filter, admin-only room add, overlap aur adjacent booking, past/reversed/too long booking, aur cancel ke permissions.

**Q: Tests ne kya cover nahi kiya?**
A: Browser UI. Front end ka koi automated test nahi hai, aur token expiry ka test bhi nahi. Next step Playwright se UI test hota.

### Improvement

**Q: Kya behtar karte?**
A: (1) Login par rate limit, (2) HttpOnly cookie, (3) JWT_SECRET na ho to server band, (4) PostgreSQL, (5) weekly calendar view, (6) email reminder, (7) recurring bookings, (8) UI tests.

---

## 7. Mushkil sawal (jo shayad poochay jayen)

**Q: Time zone ka kya?**
A: Sab times UTC ma save hote hain, aur browser local time dikhata hai. Limitation: agar do campus alag time zone ma hon to "aaj" ki definition ke liye alag handling chahiye.

**Q: Booking ki date filter `substr(start_time,1,10)` UTC date par chalta hai, local par nahi. Masla?**
A: Haan. Pakistan (UTC+5) ma raat 12 se 5 baje ki booking UTC ke hisab se pichle din ki date ma aa sakti hai. Behtar hal ye hai ke date ko local midnight ki range bana kar bhejen. Ye ek known limitation hai.

**Q: Kya admin room delete kare to bookings ka kya hoga?**
A: Cascade se wo bookings bhi delete hoti hain. Real system ma behtar hai ke pehle users ko bataya jaye ya room ko "inactive" mark kiya jaye.

**Q: Express 5 kyun?**
A: Ye current major version hai. Async errors ko behtar handle karta hai. (Agar ye sawal aaye aur tumhe pakka na pata ho to bolo "mujhe is ki detail abhi yaad nahi, lekin maine documentation se version chuna".)

---

## 8. Live code change ke liye tayari

Interviewer keh sakta hai: "Ye feature abhi add karo". In ko pehle se try kar lo:

| Feature | Kahan badlo |
|---|---|
| Max booking 4 ghante ki jaga 2 ghante | `MAX_HOURS` in `src/routes/bookings.js` |
| Naya room type "hall" | `CHECK` in `src/db.js` aur `TYPES` in `src/routes/rooms.js` (purani DB file delete karni paregi) |
| Booking edit karna (PUT) | `bookings.js` ma route, wohi overlap check, apni booking ko ignore kar ke (`AND id != ?`) |
| Room ki bookings ka count | `rooms.js` ma `LEFT JOIN bookings ... GROUP BY` |
| Login par attempts limit | Middleware jo IP ke hisab se count rakhe |

---

## 9. Imandari ka mashwara

- Agar poochay "kya tumne akele bana?", jo sach hai wahi batao. Agar tools ya AI ki madad li to saaf kaho aur **zor do ke tumne code samjha aur chalaya**.
- Jo cheez nahi pata, kaho "mujhe pakka nahi, main check kar ke batata hun". Andaza lagana worse hai.
- Jo cheez tumne test nahi ki (jaise UI), usay "tested" mat kaho.

## 10. Interview se pehle checklist

- [ ] Project apni machine par chala liya aur 5 minute ka demo kar liya
- [ ] `npm test` chal gaya
- [ ] `bookings.js` poori file parh li
- [ ] Section 6 ke jawab bina dekhe bol sakte ho
- [ ] Cover page par apna naam bhar diya
