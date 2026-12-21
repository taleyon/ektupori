// Ektu Pori server: student accounts, each account's cloud backup, Study Room chat, and a pass-through for the Nobel Prize API.
// Everything else on the site is a static file. All accounts and messages live in one SQLite-backed
// Durable Object, so there is nothing to set up by hand.
import { DurableObject } from 'cloudflare:workers';

const DAY = 86400000;
// A backup is the app's own data without PDF files, gzipped by the browser. Rows are kept under 2 MB.
const BACKUP = { max: 20 * 1024 * 1024, part: 1536 * 1024 };
const LIMIT = { text: 2000, file: 1500000, roomFiles: 60000000, roomMessages: 5000, members: 200, rooms: 30, page: 50 };
const COOKIE = 'ektu_session';
const SESSION_DAYS = 60;
const FILE_TYPES = { 'image/jpeg': [0xff, 0xd8, 0xff], 'image/png': [0x89, 0x50, 0x4e, 0x47], 'image/webp': [0x52, 0x49, 0x46, 0x46], 'application/pdf': [0x25, 0x50, 0x44, 0x46] };

const encoder = new TextEncoder();
const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
const unhex = text => Uint8Array.from(text.match(/../g), pair => parseInt(pair, 16));
const randomHex = size => hex(crypto.getRandomValues(new Uint8Array(size)));
const sha256 = async text => hex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
// No 0/O, 1/I/L: these codes are read aloud and typed by hand.
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function randomCode(size) {
  let out = '';
  while (out.length < size) for (const b of crypto.getRandomValues(new Uint8Array(size))) if (b < 248 && out.length < size) out += CODE_LETTERS[b % 31];
  return out;
}
const cleanCode = value => String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// `code` is what the page shows a translated message for.
class Refusal extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
const refuse = (status, code) => { throw new Refusal(status, code); };

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
}

async function nobel() {
  const upstream = await fetch('https://api.nobelprize.org/2.1/nobelPrizes?limit=1000', { headers: { accept: 'application/json' }, cf: { cacheTtl: 900, cacheEverything: true } }).catch(() => null);
  if (!upstream?.ok) return json({ error: 'nobel_unavailable' }, 502);
  return new Response(upstream.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=900', 'x-content-type-options': 'nosniff' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (url.pathname === '/api/nobel' && request.method === 'GET') return nobel();
    // The session cookie is SameSite=Strict; this also stops other sites' pages from calling the API.
    const origin = request.headers.get('origin');
    if (origin && origin !== url.origin) return json({ error: 'bad_origin' }, 403);
    if (request.method !== 'GET' && request.headers.get('x-ektupori') !== '1') return json({ error: 'bad_origin' }, 403);
    return env.HUB.get(env.HUB.idFromName('main')).fetch(request);
  }
};

export class Hub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.hits = new Map();
    ctx.blockConcurrencyWhile(async () => this.sql.exec(`
      CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, handle TEXT UNIQUE NOT NULL, name TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, recovery TEXT NOT NULL, created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user INTEGER NOT NULL, expires INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user);
      CREATE TABLE IF NOT EXISTS rooms(id INTEGER PRIMARY KEY, name TEXT NOT NULL, code TEXT UNIQUE NOT NULL, owner INTEGER NOT NULL, created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS members(room INTEGER NOT NULL, user INTEGER NOT NULL, joined INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(room, user));
      CREATE INDEX IF NOT EXISTS members_user ON members(user);
      CREATE TABLE IF NOT EXISTS banned(room INTEGER NOT NULL, user INTEGER NOT NULL, PRIMARY KEY(room, user));
      CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT, room INTEGER NOT NULL, user INTEGER NOT NULL, at INTEGER NOT NULL, text TEXT NOT NULL, reply INTEGER, file INTEGER);
      CREATE INDEX IF NOT EXISTS messages_room ON messages(room, id);
      CREATE TABLE IF NOT EXISTS files(id INTEGER PRIMARY KEY AUTOINCREMENT, room INTEGER NOT NULL, name TEXT NOT NULL, type TEXT NOT NULL, size INTEGER NOT NULL, data BLOB NOT NULL);
      CREATE INDEX IF NOT EXISTS files_room ON files(room);
      CREATE TABLE IF NOT EXISTS backups(user INTEGER PRIMARY KEY, version INTEGER NOT NULL, saved INTEGER NOT NULL, size INTEGER NOT NULL, enc TEXT NOT NULL, device TEXT NOT NULL DEFAULT '');
      CREATE TABLE IF NOT EXISTS backup_parts(user INTEGER NOT NULL, n INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY(user, n));
      CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, user INTEGER, ref TEXT NOT NULL, kind TEXT NOT NULL, item TEXT NOT NULL, note TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0);`));
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  rows(query, ...args) { return this.sql.exec(query, ...args).toArray(); }
  row(query, ...args) { return this.rows(query, ...args)[0]; }

  // Counts events per key in memory. Enough to stop password guessing and message floods.
  throttle(key, max, windowMs) {
    const now = Date.now();
    if (this.hits.size > 20000) for (const [k, v] of this.hits) if (v.until < now) this.hits.delete(k);
    let entry = this.hits.get(key);
    if (!entry || entry.until < now) this.hits.set(key, entry = { count: 0, until: now + windowMs });
    if (++entry.count > max) refuse(429, 'too_many');
  }

  async fetch(request) {
    try { return await this.route(request, new URL(request.url)); }
    catch (error) {
      if (error instanceof Refusal) return json({ error: error.code }, error.status);
      console.error(error);
      return json({ error: 'server' }, 500);
    }
  }

  async route(request, url) {
    const method = request.method, path = url.pathname.slice(5), ip = request.headers.get('cf-connecting-ip') || 'local';
    const cookie = (request.headers.get('cookie') || '').match(/(?:^|;\s*)ektu_session=([a-f0-9]{64})/)?.[1];
    const secure = url.protocol === 'https:';

    if (method === 'POST' && path === 'signup') return this.signup(await this.body(request), ip, secure);
    if (method === 'POST' && path === 'login') return this.login(await this.body(request), ip, secure);
    if (method === 'POST' && path === 'recover') return this.recover(await this.body(request), ip, secure);
    if (method === 'POST' && path === 'report') return this.report(await this.body(request), ip, cookie);

    const token = cookie ? await sha256(cookie) : '';
    const me = token && this.row('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user WHERE s.token = ? AND s.expires > ?', token, Date.now());
    if (path === 'me' && method === 'GET') return json(me ? { user: this.person(me), rooms: this.roomsOf(me.id), admin: this.isAdmin(me) || undefined } : { user: null });
    if (!me) refuse(401, 'login');

    if (path === 'ws') {
      if (request.headers.get('upgrade') !== 'websocket') refuse(426, 'server');
      // A browser always sends Origin here, and the Worker has already compared it with the site.
      if (!request.headers.get('origin')) refuse(403, 'bad_origin');
      const { 0: client, 1: server } = new WebSocketPair();
      const first = !this.online(me.id);
      this.ctx.acceptWebSocket(server, ['user:' + me.id, 'session:' + token]);
      if (first) this.presence(me.id, true);
      return new Response(null, { status: 101, webSocket: client });
    }
    if (method === 'POST' && path === 'logout') {
      this.sql.exec('DELETE FROM sessions WHERE token = ?', token);
      for (const socket of this.ctx.getWebSockets('session:' + token)) socket.close(4001, 'logout');
      return json({ ok: true }, 200, { 'set-cookie': this.cookie('', 0, secure) });
    }
    if (method === 'POST' && path === 'password') return this.changePassword(me, await this.body(request), token, ip);
    if (method === 'POST' && path === 'account/delete') return this.deleteAccount(me, await this.body(request), ip, secure);
    if (path === 'reports' && method === 'GET') { if (!this.isAdmin(me)) refuse(403, 'not_admin'); return json({ reports: this.rows(`SELECT r.id, r.at, r.ref, r.kind, r.item, r.note, r.done, u.handle FROM reports r LEFT JOIN users u ON u.id = r.user WHERE r.done = ? ORDER BY r.id DESC LIMIT 300`, url.searchParams.get('done') === '1' ? 1 : 0) }); }
    if (path === 'reports/done' && method === 'POST') { if (!this.isAdmin(me)) refuse(403, 'not_admin'); const b = await this.body(request); this.sql.exec('UPDATE reports SET done = ? WHERE id = ?', b.undo ? 0 : 1, Number(b.id) || 0); return json({ ok: true }); }
    if (path === 'backup' && method === 'GET') return this.readBackup(me, url);
    if (path === 'backup' && method === 'PUT') return this.writeBackup(me, request, url);
    if (path === 'backup' && method === 'DELETE') { this.dropBackup(me.id); return json({ ok: true }); }
    if (path === 'rooms' && method === 'GET') return json({ rooms: this.roomsOf(me.id) });
    if (path === 'rooms' && method === 'POST') return this.createRoom(me, await this.body(request));
    if (path === 'rooms/join' && method === 'POST') return this.joinRoom(me, await this.body(request));

    const file = path.match(/^files\/(\d{1,15})$/);
    if (file && method === 'GET') return this.readFile(me, +file[1]);

    const inRoom = path.match(/^rooms\/(\d{1,15})(?:\/([a-z]+)(?:\/(\d{1,15}))?)?$/);
    if (!inRoom) refuse(404, 'not_found');
    const room = this.row('SELECT r.* FROM rooms r JOIN members m ON m.room = r.id WHERE r.id = ? AND m.user = ?', +inRoom[1], me.id);
    if (!room) refuse(404, 'not_found');
    const [what, target] = [inRoom[2] || '', +inRoom[3] || 0], owner = room.owner === me.id;

    if (method === 'GET' && !what) return this.openRoom(me, room, +url.searchParams.get('before') || 0);
    if (method === 'DELETE' && !what) { if (!owner) refuse(403, 'owner_only'); return this.deleteRoom(room); }
    if (method === 'POST' && what === 'messages') return this.postMessage(me, room, await this.body(request));
    if (method === 'DELETE' && what === 'messages') return this.deleteMessage(me, room, target, owner);
    if (method === 'POST' && what === 'files') return this.postFile(me, room, request);
    if (method === 'POST' && what === 'seen') { this.markSeen(room.id, me.id, +(await this.body(request)).id || 0); return json({ ok: true }); }
    if (method === 'POST' && what === 'leave') return this.leave(me.id, room);
    if (!owner) refuse(403, 'owner_only');
    if (method === 'POST' && what === 'name') {
      const name = this.roomName((await this.body(request)).name);
      this.sql.exec('UPDATE rooms SET name = ? WHERE id = ?', name, room.id);
      this.toRoom(room.id, { type: 'rooms' });
      return json({ ok: true });
    }
    if (method === 'POST' && what === 'code') return json({ code: this.newCode(room.id) });
    if (method === 'DELETE' && what === 'members') {
      if (target === me.id || !this.row('SELECT 1 AS x FROM members WHERE room = ? AND user = ?', room.id, target)) refuse(404, 'not_found');
      this.sql.exec('DELETE FROM members WHERE room = ? AND user = ?', room.id, target);
      this.sql.exec('INSERT OR IGNORE INTO banned(room, user) VALUES(?, ?)', room.id, target);
      this.toUser(target, { type: 'removed', room: room.id });
      this.toRoom(room.id, { type: 'members', room: room.id });
      return json({ code: this.newCode(room.id) });
    }
    refuse(404, 'not_found');
  }

  async body(request) {
    const text = await request.text();
    if (text.length > 20000) refuse(413, 'too_long');
    try { const value = JSON.parse(text || '{}'); if (value && typeof value === 'object') return value; } catch { /* handled below */ }
    refuse(400, 'server');
  }

  // ---------- accounts ----------
  person(user) { return { id: user.id, handle: user.handle, name: user.name }; }
  cookie(value, days, secure) { return `${COOKIE}=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${days * 86400}${secure ? '; Secure' : ''}`; }

  async hash(password, salt) {
    const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: 100000 }, key, 256));
  }
  async matches(password, user) {
    // Work even for an unknown ID, so the answer takes the same time.
    const hash = await this.hash(String(password ?? '').slice(0, 200), user?.salt || '00'.repeat(16));
    return Boolean(user) && crypto.subtle.timingSafeEqual(encoder.encode(hash), encoder.encode(user.hash));
  }
  checkPassword(value, handle) {
    const password = String(value ?? '');
    if (password.length < 8 || password.length > 200) refuse(400, 'password_short');
    if (password.toLowerCase() === handle || /^(.)\1+$/.test(password) || ['12345678', '123456789', '1234567890', 'password', 'bangladesh'].includes(password.toLowerCase())) refuse(400, 'password_weak');
    return password;
  }
  async startSession(user, secure, extra = {}) {
    const raw = randomHex(32), token = await sha256(raw);
    this.sql.exec('DELETE FROM sessions WHERE expires < ?', Date.now());
    this.sql.exec('INSERT INTO sessions(token, user, expires) VALUES(?, ?, ?)', token, user.id, Date.now() + SESSION_DAYS * DAY);
    return json({ user: this.person(user), rooms: this.roomsOf(user.id), ...extra }, 200, { 'set-cookie': this.cookie(raw, SESSION_DAYS, secure) });
  }
  endSessions(user, except = '') {
    for (const { token } of this.rows('SELECT token FROM sessions WHERE user = ? AND token <> ?', user, except)) for (const socket of this.ctx.getWebSockets('session:' + token)) socket.close(4001, 'logout');
    this.sql.exec('DELETE FROM sessions WHERE user = ? AND token <> ?', user, except);
  }

  async signup(body, ip, secure) {
    const handle = String(body.id ?? '').trim().toLowerCase(), name = String(body.name ?? '').replace(/\s+/g, ' ').trim();
    if (!/^[a-z0-9][a-z0-9_.]{2,19}$/.test(handle)) refuse(400, 'bad_id');
    if (!name || name.length > 40) refuse(400, 'bad_name');
    const password = this.checkPassword(body.password, handle);
    this.throttle('signup:' + ip, 30, DAY);
    if (this.row('SELECT 1 AS x FROM users WHERE handle = ?', handle)) refuse(409, 'id_taken');
    const salt = randomHex(16), hash = await this.hash(password, salt), recovery = randomCode(16), recoveryHash = await sha256(recovery);
    let user;
    try { user = this.row('INSERT INTO users(handle, name, salt, hash, recovery, created) VALUES(?, ?, ?, ?, ?, ?) RETURNING *', handle, name, salt, hash, recoveryHash, Date.now()); }
    catch { refuse(409, 'id_taken'); }
    return this.startSession(user, secure, { recovery });
  }
  async login(body, ip, secure) {
    const handle = String(body.id ?? '').trim().toLowerCase().slice(0, 40);
    this.throttle('login:' + ip, 60, 15 * 60000);
    this.throttle('login:' + ip + ':' + handle, 8, 15 * 60000);
    const user = this.row('SELECT * FROM users WHERE handle = ?', handle);
    if (!await this.matches(body.password, user)) refuse(401, 'bad_login');
    this.hits.delete('login:' + ip + ':' + handle);
    return this.startSession(user, secure);
  }
  async recover(body, ip, secure) {
    const handle = String(body.id ?? '').trim().toLowerCase().slice(0, 40);
    this.throttle('recover:' + ip, 10, 60 * 60000);
    const password = this.checkPassword(body.password, handle);
    const user = this.row('SELECT * FROM users WHERE handle = ?', handle);
    if (!user || await sha256(cleanCode(body.code)) !== user.recovery) refuse(401, 'bad_recovery');
    return this.startSession(user, secure, { recovery: await this.setPassword(user, password) });
  }
  // A new password also ends every other session and replaces the recovery code.
  async setPassword(user, password, keep = '') {
    const salt = randomHex(16), hash = await this.hash(password, salt), recovery = randomCode(16);
    this.sql.exec('UPDATE users SET salt = ?, hash = ?, recovery = ? WHERE id = ?', salt, hash, await sha256(recovery), user.id);
    this.endSessions(user.id, keep);
    return recovery;
  }
  async changePassword(me, body, token) {
    this.throttle('password:' + me.id, 8, 15 * 60000);
    if (!await this.matches(body.old, me)) refuse(403, 'bad_password');
    return json({ recovery: await this.setPassword(me, this.checkPassword(body.password, me.handle), token) });
  }
  // ---------- mistake reports ----------
  // Anyone may say a question looks wrong; signing in is not needed. The accounts named in the ADMIN
  // variable (Cloudflare dashboard, comma-separated IDs) can read them.
  isAdmin(user) { return String(this.env?.ADMIN || '').toLowerCase().split(/[\s,]+/).filter(Boolean).includes(String(user.handle).toLowerCase()); }
  async report(body, ip, cookie) {
    this.throttle('report:' + ip, 40, 60 * 60000);
    const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);
    const ref = clip(body.ref, 160), kind = clip(body.kind, 40), item = clip(body.item, 1500), note = clip(body.note, 1000);
    if (!ref || !kind || !item) refuse(400, 'server');
    if (this.row('SELECT COUNT(*) AS n FROM reports WHERE done = 0').n > 5000) refuse(429, 'too_many');
    const token = cookie ? await sha256(cookie) : '', user = token && this.row('SELECT user FROM sessions WHERE token = ? AND expires > ?', token, Date.now());
    if (this.row('SELECT 1 AS x FROM reports WHERE ref = ? AND kind = ? AND note = ? AND done = 0', ref, kind, note)) return json({ ok: true, again: true });
    this.sql.exec('INSERT INTO reports(at, user, ref, kind, item, note) VALUES (?, ?, ?, ?, ?, ?)', Date.now(), user?.user ?? null, ref, kind, item, note);
    return json({ ok: true });
  }

  async deleteAccount(me, body, ip, secure) {
    this.throttle('password:' + me.id, 8, 15 * 60000);
    if (!await this.matches(body.password, me)) refuse(403, 'bad_password');
    for (const room of this.rows('SELECT r.* FROM rooms r JOIN members m ON m.room = r.id WHERE m.user = ?', me.id)) this.leave(me.id, room);
    for (const room of this.rows('SELECT DISTINCT room FROM messages WHERE user = ?', me.id)) {
      this.sql.exec('DELETE FROM files WHERE id IN (SELECT file FROM messages WHERE room = ? AND user = ?)', room.room, me.id);
      this.sql.exec('DELETE FROM messages WHERE room = ? AND user = ?', room.room, me.id);
      this.toRoom(room.room, { type: 'reload', room: room.room });
    }
    this.endSessions(me.id);
    this.sql.exec('DELETE FROM banned WHERE user = ?', me.id);
    this.dropBackup(me.id);
    this.sql.exec('UPDATE reports SET user = NULL WHERE user = ?', me.id);
    this.sql.exec('DELETE FROM users WHERE id = ?', me.id);
    return json({ ok: true }, 200, { 'set-cookie': this.cookie('', 0, secure) });
  }

  // ---------- backup ----------
  // One copy per account. A write names the version it was based on, so two devices cannot overwrite
  // each other: the second gets 409, fetches the newer copy, merges it and tries again.
  backupInfo(user) { const b = this.row('SELECT version, saved, size, device FROM backups WHERE user = ?', user); return b ? { version: b.version, saved: b.saved, size: b.size, device: b.device } : { version: 0 }; }
  readBackup(me, url) {
    const b = this.row('SELECT * FROM backups WHERE user = ?', me.id);
    if (!b || url.searchParams.get('meta') === '1' || +url.searchParams.get('have') === b.version) return json(this.backupInfo(me.id));
    const parts = this.rows('SELECT data FROM backup_parts WHERE user = ? ORDER BY n', me.id).map(p => new Uint8Array(p.data));
    const body = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0;
    for (const p of parts) { body.set(p, at); at += p.length; }
    return new Response(body, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-backup-version': String(b.version), 'x-backup-saved': String(b.saved), 'x-backup-enc': b.enc } });
  }
  async writeBackup(me, request, url) {
    this.throttle('backup:' + me.id, 240, 60 * 60000);
    const enc = url.searchParams.get('enc') === 'gzip' ? 'gzip' : 'json', base = +url.searchParams.get('base') || 0, device = String(url.searchParams.get('device') || '').slice(0, 40);
    if (+(request.headers.get('content-length') || 0) > BACKUP.max) refuse(413, 'backup_big');
    const data = new Uint8Array(await request.arrayBuffer());
    if (!data.length) refuse(400, 'server');
    if (data.length > BACKUP.max) refuse(413, 'backup_big');
    const current = this.row('SELECT version FROM backups WHERE user = ?', me.id)?.version || 0;
    if (current !== base) return json({ error: 'conflict', version: current }, 409);
    const version = current + 1, saved = Date.now();
    this.ctx.storage.transactionSync(() => {
      this.sql.exec('DELETE FROM backup_parts WHERE user = ?', me.id);
      for (let n = 0, at = 0; at < data.length; n++, at += BACKUP.part) this.sql.exec('INSERT INTO backup_parts(user, n, data) VALUES(?, ?, ?)', me.id, n, data.subarray(at, at + BACKUP.part));
      this.sql.exec('INSERT INTO backups(user, version, saved, size, enc, device) VALUES(?, ?, ?, ?, ?, ?) ON CONFLICT(user) DO UPDATE SET version = excluded.version, saved = excluded.saved, size = excluded.size, enc = excluded.enc, device = excluded.device', me.id, version, saved, data.length, enc, device);
    });
    return json({ version, saved, size: data.length });
  }
  dropBackup(user) { this.sql.exec('DELETE FROM backup_parts WHERE user = ?', user); this.sql.exec('DELETE FROM backups WHERE user = ?', user); }

  // ---------- rooms ----------
  roomName(value) {
    const name = String(value ?? '').replace(/\s+/g, ' ').trim();
    if (!name || name.length > 60) refuse(400, 'bad_room_name');
    return name;
  }
  roomsOf(user) {
    return this.rows(`SELECT r.id, r.name, r.owner = ?1 AS owner, (SELECT COUNT(*) FROM members WHERE room = r.id) AS members,
      (SELECT COUNT(*) FROM messages WHERE room = r.id AND id > m.seen AND user <> ?1) AS unread,
      l.at, l.text, l.file IS NOT NULL AS file, u.name AS who FROM members m JOIN rooms r ON r.id = m.room
      LEFT JOIN messages l ON l.id = (SELECT MAX(id) FROM messages WHERE room = r.id) LEFT JOIN users u ON u.id = l.user
      WHERE m.user = ?1 ORDER BY COALESCE(l.at, r.created) DESC`, user).map(r => ({ ...r, owner: !!r.owner, file: !!r.file, text: (r.text || '').slice(0, 80) }));
  }
  newCode(room) {
    const code = randomCode(8);
    this.sql.exec('UPDATE rooms SET code = ? WHERE id = ?', code, room);
    return code;
  }
  checkRoomCount(user) { if (this.row('SELECT COUNT(*) AS n FROM members WHERE user = ?', user).n >= LIMIT.rooms) refuse(400, 'too_many_rooms'); }
  createRoom(me, body) {
    const name = this.roomName(body.name);
    this.throttle('room:' + me.id, 10, DAY);
    this.checkRoomCount(me.id);
    const room = this.row('INSERT INTO rooms(name, code, owner, created) VALUES(?, ?, ?, ?) RETURNING id', name, randomCode(8), me.id, Date.now());
    this.sql.exec('INSERT INTO members(room, user, joined) VALUES(?, ?, ?)', room.id, me.id, Date.now());
    return json({ id: room.id });
  }
  joinRoom(me, body) {
    this.throttle('join:' + me.id, 20, 60 * 60000);
    const room = this.row('SELECT * FROM rooms WHERE code = ?', cleanCode(body.code));
    if (!room || this.row('SELECT 1 AS x FROM banned WHERE room = ? AND user = ?', room.id, me.id)) refuse(404, 'bad_code');
    if (!this.row('SELECT 1 AS x FROM members WHERE room = ? AND user = ?', room.id, me.id)) {
      this.checkRoomCount(me.id);
      if (this.row('SELECT COUNT(*) AS n FROM members WHERE room = ?', room.id).n >= LIMIT.members) refuse(400, 'room_full');
      const last = this.row('SELECT COALESCE(MAX(id), 0) AS id FROM messages WHERE room = ?', room.id).id;
      this.sql.exec('INSERT INTO members(room, user, joined, seen) VALUES(?, ?, ?, ?)', room.id, me.id, Date.now(), last);
      this.toRoom(room.id, { type: 'members', room: room.id });
    }
    return json({ id: room.id });
  }
  leave(user, room) {
    this.sql.exec('DELETE FROM members WHERE room = ? AND user = ?', room.id, user);
    if (room.owner === user) {
      const next = this.row('SELECT user FROM members WHERE room = ? ORDER BY joined LIMIT 1', room.id);
      if (!next) return this.deleteRoom(room);
      this.sql.exec('UPDATE rooms SET owner = ? WHERE id = ?', next.user, room.id);
    }
    this.toRoom(room.id, { type: 'members', room: room.id });
    return json({ ok: true });
  }
  deleteRoom(room) {
    const members = this.rows('SELECT user FROM members WHERE room = ?', room.id);
    for (const table of ['messages', 'files', 'members', 'banned']) this.sql.exec(`DELETE FROM ${table} WHERE room = ?`, room.id);
    this.sql.exec('DELETE FROM rooms WHERE id = ?', room.id);
    for (const { user } of members) this.toUser(user, { type: 'removed', room: room.id });
    return json({ ok: true });
  }
  openRoom(me, room, before) {
    const messages = this.messages('m.room = ? AND m.id < ?', room.id, before || Number.MAX_SAFE_INTEGER);
    const result = { messages, more: messages.length === LIMIT.page };
    if (!before) {
      this.markSeen(room.id, me.id, messages.at(-1)?.id || 0);
      result.room = { id: room.id, name: room.name, code: room.code, owner: room.owner };
      result.members = this.rows('SELECT u.id, u.handle, u.name FROM members m JOIN users u ON u.id = m.user WHERE m.room = ? ORDER BY m.joined', room.id).map(u => ({ ...u, online: this.online(u.id) }));
    }
    return json(result);
  }
  messages(where, ...args) {
    return this.rows(`SELECT m.id, m.room, m.user, m.at, m.text, u.name, f.id AS fid, f.name AS fname, f.type AS ftype, f.size AS fsize, q.id AS qid, q.text AS qtext, qu.name AS qname
      FROM messages m LEFT JOIN users u ON u.id = m.user LEFT JOIN files f ON f.id = m.file LEFT JOIN messages q ON q.id = m.reply LEFT JOIN users qu ON qu.id = q.user
      WHERE ${where} ORDER BY m.id DESC LIMIT ${LIMIT.page}`, ...args).reverse().map(m => ({
      id: m.id, room: m.room, user: m.user, name: m.name, at: m.at, text: m.text,
      ...(m.fid ? { file: { id: m.fid, name: m.fname, type: m.ftype, size: m.fsize } } : {}), ...(m.qid ? { reply: { id: m.qid, name: m.qname, text: m.qtext.slice(0, 140) } } : {})
    }));
  }
  markSeen(room, user, id) { this.sql.exec('UPDATE members SET seen = MAX(seen, ?) WHERE room = ? AND user = ?', id, room, user); }

  // ---------- messages ----------
  addMessage(me, room, text, reply, file) {
    if (reply && !this.row('SELECT 1 AS x FROM messages WHERE id = ? AND room = ?', reply, room.id)) reply = null;
    const { id } = this.row('INSERT INTO messages(room, user, at, text, reply, file) VALUES(?, ?, ?, ?, ?, ?) RETURNING id', room.id, me.id, Date.now(), text, reply || null, file || null);
    this.markSeen(room.id, me.id, id);
    if (id % 50 === 0) this.trim(room.id);
    const message = this.messages('m.id = ?', id)[0];
    this.toRoom(room.id, { type: 'message', message });
    return json({ message });
  }
  trim(room) {
    const old = this.row('SELECT id FROM messages WHERE room = ? ORDER BY id DESC LIMIT 1 OFFSET ?', room, LIMIT.roomMessages);
    if (!old) return;
    this.sql.exec('DELETE FROM files WHERE id IN (SELECT file FROM messages WHERE room = ? AND id <= ?)', room, old.id);
    this.sql.exec('DELETE FROM messages WHERE room = ? AND id <= ?', room, old.id);
  }
  postMessage(me, room, body) {
    const text = String(body.text ?? '').trim();
    if (!text) refuse(400, 'empty');
    if (text.length > LIMIT.text) refuse(400, 'too_long');
    this.throttle('message:' + me.id, 20, 10000);
    return this.addMessage(me, room, text, +body.reply || 0);
  }
  async postFile(me, room, request) {
    this.throttle('file:' + me.id, 30, 60 * 60000);
    const type = (request.headers.get('content-type') || '').split(';')[0], magic = FILE_TYPES[type];
    if (!magic) refuse(415, 'bad_file');
    if (+request.headers.get('content-length') > LIMIT.file) refuse(413, 'file_big');
    const data = await request.arrayBuffer(), head = new Uint8Array(data, 0, Math.min(4, data.byteLength));
    if (data.byteLength > LIMIT.file) refuse(413, 'file_big');
    if (magic.some((byte, i) => head[i] !== byte)) refuse(415, 'bad_file');
    let name = 'file';
    try { name = decodeURIComponent(request.headers.get('x-file-name') || '').replace(/[\u0000-\u001f\\/:*?"<>|]/g, ' ').trim().slice(0, 100) || 'file'; } catch { /* keep the default */ }
    // The body arrived after the membership check, so check again.
    if (!this.row('SELECT 1 AS x FROM members WHERE room = ? AND user = ?', room.id, me.id)) refuse(404, 'not_found');
    if (this.row('SELECT COALESCE(SUM(size), 0) AS n FROM files WHERE room = ?', room.id).n + data.byteLength > LIMIT.roomFiles) refuse(400, 'room_files_full');
    const { id } = this.row('INSERT INTO files(room, name, type, size, data) VALUES(?, ?, ?, ?, ?) RETURNING id', room.id, name, type, data.byteLength, data);
    return this.addMessage(me, room, '', 0, id);
  }
  readFile(me, id) {
    const file = this.row('SELECT f.* FROM files f JOIN members m ON m.room = f.room WHERE f.id = ? AND m.user = ?', id, me.id);
    if (!file) refuse(404, 'not_found');
    const inline = file.type.startsWith('image/');
    return new Response(file.data, { headers: { 'content-type': file.type, 'content-length': String(file.size), 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'content-disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(file.name)}` } });
  }
  deleteMessage(me, room, id, owner) {
    const message = this.row('SELECT * FROM messages WHERE id = ? AND room = ?', id, room.id);
    if (!message) refuse(404, 'not_found');
    if (message.user !== me.id && !owner) refuse(403, 'owner_only');
    if (message.file) this.sql.exec('DELETE FROM files WHERE id = ?', message.file);
    this.sql.exec('DELETE FROM messages WHERE id = ?', id);
    this.toRoom(room.id, { type: 'deleted', room: room.id, id });
    return json({ ok: true });
  }

  // ---------- live updates ----------
  online(user) { return this.ctx.getWebSockets('user:' + user).some(socket => socket.readyState === 1); }
  toUser(user, event) {
    const text = JSON.stringify(event);
    for (const socket of this.ctx.getWebSockets('user:' + user)) try { socket.send(text); } catch { /* already closed */ }
  }
  toRoom(room, event) { for (const { user } of this.rows('SELECT user FROM members WHERE room = ?', room)) this.toUser(user, event); }
  presence(user, on) {
    for (const other of this.rows('SELECT DISTINCT b.user FROM members a JOIN members b ON b.room = a.room WHERE a.user = ? AND b.user <> ?', user, user)) this.toUser(other.user, { type: 'presence', user, on });
  }
  webSocketMessage() { /* The page only listens; it writes through the API. */ }
  webSocketClose(socket) { this.closed(socket); }
  webSocketError(socket) { this.closed(socket); }
  closed(socket) {
    const user = +(this.ctx.getTags(socket).find(tag => tag.startsWith('user:')) || '').slice(5);
    if (user && !this.ctx.getWebSockets('user:' + user).some(other => other !== socket && other.readyState === 1)) this.presence(user, false);
  }
}
