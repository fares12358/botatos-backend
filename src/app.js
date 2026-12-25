'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { catalog } = require('./games');

const MIN = 60 * 1000;
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const rand = (n = 32) => crypto.randomBytes(n).toString('base64url');
const safeEq = (a, b) => {
  const x = Buffer.from(sha(a)); const y = Buffer.from(sha(b));
  return crypto.timingSafeEqual(x, y);
};

class HttpError extends Error {
  constructor(status, code, message, extra) { super(message || code); this.status = status; this.code = code; this.extra = extra; }
}
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function createApp({ store, mailer, config }) {
  const games = catalog(config.extraGames);
  const gameIds = new Set(games.map((g) => g.id));
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '20kb' }));
  app.use(cookieParser());

  // CORS: extension service workers bypass it with host_permissions; this covers extension pages.
  app.use((req, res, next) => {
    const o = req.headers.origin;
    if (o && (o.startsWith('chrome-extension://') || config.corsOrigins.includes(o))) {
      res.setHeader('Access-Control-Allow-Origin', o);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    next();
  });

  app.use(wrap(async (req, res, next) => { await store.init(); next(); }));

  // ---------- helpers ----------
  function limit(name, max, windowMs, keyFn) {
    return wrap(async (req, res, next) => {
      const k = keyFn(req);
      if (!k) return next();
      const n = await store.rateHit(`${name}:${k}`, windowMs);
      if (n > max) {
        res.setHeader('Retry-After', Math.ceil(windowMs / 1000));
        throw new HttpError(429, 'RATE_LIMITED', 'Too many attempts. Try again later.');
      }
      next();
    });
  }
  const byIp = (req) => req.ip || 'noip';
  const byEmail = (req) => (req.body && typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : '');

  const normEmail = (v) => {
    if (typeof v !== 'string') throw new HttpError(400, 'INVALID_INPUT', 'email is required');
    const e = v.trim().toLowerCase();
    if (!EMAIL_RE.test(e) || e.length > 254) throw new HttpError(400, 'INVALID_INPUT', 'invalid email');
    return e;
  };
  const checkPassword = (v, field = 'password') => {
    if (typeof v !== 'string' || v.length < 8 || v.length > 72) throw new HttpError(400, 'INVALID_INPUT', `${field} must be 8-72 characters`);
    return v;
  };
  const normStore = (v) => {
    if (typeof v !== 'string') throw new HttpError(400, 'INVALID_INPUT', 'storeName is required');
    const s = v.trim().replace(/\s+/g, ' ');
    if (s.length < 2 || s.length > 64) throw new HttpError(400, 'INVALID_INPUT', 'storeName must be 2-64 characters');
    return s;
  };
  const sameStore = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  const normGames = (v) => {
    if (!Array.isArray(v) || v.length > 50) throw new HttpError(400, 'INVALID_INPUT', 'games must be an array');
    const out = [...new Set(v.map((g) => String(g).trim().toLowerCase()))];
    for (const g of out) if (!gameIds.has(g)) throw new HttpError(400, 'INVALID_INPUT', `unknown game: ${g}`);
    return out;
  };
  // "YYYY-MM-DD" -> end of that day (UTC)
  const parseDate = (v) => {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new HttpError(400, 'INVALID_INPUT', 'expiresAt must be YYYY-MM-DD');
    const d = new Date(v + 'T23:59:59.999Z');
    if (Number.isNaN(d.getTime())) throw new HttpError(400, 'INVALID_INPUT', 'invalid date');
    return d;
  };
  const isExpired = (u) => !u.permanent && (!u.expiresAt || new Date(u.expiresAt).getTime() < Date.now());

  function problem(u) {
    if (u.disabled) return new HttpError(403, 'ACCOUNT_DISABLED', 'This account is disabled.');
    if (isExpired(u)) return new HttpError(403, 'SUBSCRIPTION_EXPIRED', 'Subscription has expired.');
    return null;
  }
  const profile = (u) => ({
    email: u.email,
    storeName: u.storeName,
    games: u.games || [],
    permanent: !!u.permanent,
    expiresAt: u.permanent || !u.expiresAt ? null : new Date(u.expiresAt).toISOString(),
    serverTime: new Date().toISOString(),
  });
  const adminView = (u) => ({
    id: u.id,
    email: u.email,
    storeName: u.storeName,
    games: u.games || [],
    permanent: !!u.permanent,
    expiresAt: u.permanent || !u.expiresAt ? null : new Date(u.expiresAt).toISOString().slice(0, 10),
    expired: isExpired(u),
    disabled: !!u.disabled,
    note: u.note || '',
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt || null,
    device: u.activeSession
      ? { name: u.activeSession.deviceName, since: u.activeSession.createdAt, lastSeen: u.activeSession.lastSeen, ip: u.activeSession.ip }
      : null,
  });

  const accessToken = (u, sid) => jwt.sign({ sid }, config.jwtSecret, {
    algorithm: 'HS256', subject: u.id, audience: 'ext', issuer: 'botatos', expiresIn: config.accessTokenMin * 60,
  });
  const newRefresh = (sid) => { const secret = rand(32); return { token: `${sid}.${secret}`, hash: sha(secret) }; };
  const refreshExpiry = () => new Date(Date.now() + config.refreshTokenDays * 86400000);

  // ---------- extension auth ----------
  async function extAuth(req, { allowExpired = false } = {}) {
    const h = req.headers.authorization || '';
    const m = /^Bearer (.+)$/.exec(h);
    if (!m) throw new HttpError(401, 'UNAUTHORIZED', 'Missing token');
    let payload;
    try {
      payload = jwt.verify(m[1], config.jwtSecret, { algorithms: ['HS256'], audience: 'ext', issuer: 'botatos', ignoreExpiration: allowExpired });
    } catch (e) {
      throw new HttpError(401, e.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'UNAUTHORIZED', 'Invalid or expired token');
    }
    const u = await store.getUserById(payload.sub);
    if (!u) throw new HttpError(401, 'UNAUTHORIZED', 'Unknown account');
    if (!u.activeSession || u.activeSession.sid !== payload.sid) {
      throw new HttpError(401, 'SESSION_REPLACED', 'This session is no longer active (logged out or replaced).');
    }
    return { user: u, sid: payload.sid };
  }

  const ext = express.Router();

  ext.post('/login', limit('login-ip', 30, 15 * MIN, byIp), limit('login-email', 10, 15 * MIN, byEmail), wrap(async (req, res) => {
    const b = req.body || {};
    const email = normEmail(b.email);
    if (typeof b.password !== 'string' || !b.password || b.password.length > 200) throw new HttpError(400, 'INVALID_INPUT', 'password is required');
    if (typeof b.deviceId !== 'string' || b.deviceId.length < 8 || b.deviceId.length > 100) throw new HttpError(400, 'INVALID_INPUT', 'deviceId is required (8-100 chars)');
    const deviceName = typeof b.deviceName === 'string' ? b.deviceName.slice(0, 80) : 'Chrome';

    const u = await store.getUserByEmail(email);
    const ok = await bcrypt.compare(b.password, u ? u.passwordHash : DUMMY_HASH);
    if (!u || !ok) throw new HttpError(401, 'INVALID_CREDENTIALS', 'Wrong email or password.');
    const pr = problem(u); if (pr) throw pr;
    if (b.storeName != null && !sameStore(b.storeName, u.storeName)) {
      throw new HttpError(403, 'STORE_MISMATCH', 'This account is not allowed for this Eldorado store.');
    }

    const sid = rand(16);
    const rt = newRefresh(sid);
    const now = new Date();
    const session = {
      sid, deviceId: b.deviceId, deviceName, ip: req.ip || '', createdAt: now, lastSeen: now,
      refreshHash: rt.hash, refreshExpiresAt: refreshExpiry(),
    };
    const idleCutoff = config.idleTimeoutMin > 0 ? new Date(Date.now() - config.idleTimeoutMin * MIN) : null;
    const claimed = await store.claimSession(u.id, session, idleCutoff);
    if (!claimed) {
      const cur = (await store.getUserById(u.id)) || u;
      throw new HttpError(409, 'ALREADY_LOGGED_IN', 'This account is already logged in on another device. Log out there first.', {
        device: cur.activeSession ? { name: cur.activeSession.deviceName, lastSeen: cur.activeSession.lastSeen } : null,
      });
    }
    await store.updateUser(u.id, { lastLoginAt: now });
    res.json({ ok: true, accessToken: accessToken(u, sid), expiresIn: config.accessTokenMin * 60, refreshToken: rt.token, profile: profile(u) });
  }));

  // Heartbeat + entitlement check. Call on start and every few minutes; the bot must stop on any non-200.
  ext.post('/session', limit('session-ip', 240, 15 * MIN, byIp), wrap(async (req, res) => {
    const { user, sid } = await extAuth(req);
    const pr = problem(user); if (pr) { await store.clearSession(user.id, sid); throw pr; }
    const b = req.body || {};
    if (b.storeName != null && !sameStore(b.storeName, user.storeName)) {
      throw new HttpError(403, 'STORE_MISMATCH', 'This account is not allowed for this Eldorado store.');
    }
    await store.updateSessionIfSid(user.id, sid, { lastSeen: new Date(), ip: req.ip || '' });
    res.json({ ok: true, profile: profile(user) });
  }));

  ext.post('/refresh', limit('refresh-ip', 120, 15 * MIN, byIp), wrap(async (req, res) => {
    const t = req.body && req.body.refreshToken;
    if (typeof t !== 'string' || t.length > 200 || !t.includes('.')) throw new HttpError(400, 'INVALID_INPUT', 'refreshToken is required');
    const [sid, secret] = t.split('.');
    const u = await store.getUserBySid(sid);
    const s = u && u.activeSession;
    if (!s || !s.refreshHash || sha(secret || '') !== s.refreshHash) {
      throw new HttpError(401, 'SESSION_REPLACED', 'Session is no longer active.');
    }
    if (new Date(s.refreshExpiresAt).getTime() < Date.now()) throw new HttpError(401, 'SESSION_EXPIRED', 'Please log in again.');
    const pr = problem(u); if (pr) { await store.clearSession(u.id, sid); throw pr; }
    const rt = newRefresh(sid);
    const ok = await store.updateSessionIfSid(u.id, sid, { refreshHash: rt.hash, refreshExpiresAt: refreshExpiry(), lastSeen: new Date() });
    if (!ok) throw new HttpError(401, 'SESSION_REPLACED', 'Session is no longer active.');
    res.json({ ok: true, accessToken: accessToken(u, sid), expiresIn: config.accessTokenMin * 60, refreshToken: rt.token, profile: profile(u) });
  }));

  ext.post('/logout', wrap(async (req, res) => {
    try {
      const { user, sid } = await extAuth(req, { allowExpired: true });
      await store.clearSession(user.id, sid);
    } catch (e) {
      if (!(e instanceof HttpError) || e.status !== 401) throw e; // already logged out = fine
    }
    res.json({ ok: true });
  }));

  ext.post('/forgot', limit('forgot-ip', 10, 60 * MIN, byIp), limit('forgot-email', 3, 60 * MIN, byEmail), wrap(async (req, res) => {
    const email = normEmail((req.body || {}).email);
    const u = await store.getUserByEmail(email);
    if (u && !u.disabled) {
      const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
      const minutes = 15;
      await store.updateUser(u.id, { reset: { codeHash: sha(config.jwtSecret + ':' + email + ':' + code), expiresAt: new Date(Date.now() + minutes * MIN), attempts: 0 } });
      try { await mailer.sendResetCode(email, code, minutes); } catch (e) { console.error('mail send failed:', e && e.code ? e.code : 'error'); }
    }
    res.json({ ok: true, message: 'If the account exists, a reset code was sent to its email.' });
  }));

  ext.post('/reset', limit('reset-ip', 20, 60 * MIN, byIp), limit('reset-email', 10, 60 * MIN, byEmail), wrap(async (req, res) => {
    const b = req.body || {};
    const email = normEmail(b.email);
    const newPassword = checkPassword(b.newPassword, 'newPassword');
    const code = typeof b.code === 'string' ? b.code.trim() : '';
    const bad = new HttpError(400, 'INVALID_CODE', 'Invalid or expired code.');
    if (!/^\d{6}$/.test(code)) throw bad;
    const u = await store.getUserByEmail(email);
    const r = u && u.reset;
    if (!r || new Date(r.expiresAt).getTime() < Date.now() || r.attempts >= 5) throw bad;
    if (sha(config.jwtSecret + ':' + email + ':' + code) !== r.codeHash) {
      await store.updateUser(u.id, { reset: { ...r, attempts: r.attempts + 1 } });
      throw bad;
    }
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await store.updateUser(u.id, { passwordHash, passwordChangedAt: new Date() }, { reset: '', activeSession: '' });
    res.json({ ok: true, message: 'Password updated. Log in with the new password.' });
  }));

  app.use('/api/auth', ext);
  app.get('/api/health', (req, res) => res.json({ ok: true }));

  // ---------- admin ----------
  const adm = express.Router();
  const adminCookie = { httpOnly: true, sameSite: 'strict', secure: config.isProd, path: '/', maxAge: 2 * 60 * MIN };

  function adminAuth(req, res, next) {
    try {
      if (req.method !== 'GET' && req.headers['x-requested-with'] !== 'dashboard') throw new HttpError(403, 'FORBIDDEN', 'Bad request origin');
      const t = req.cookies && req.cookies.adm;
      if (!t) throw new HttpError(401, 'UNAUTHORIZED', 'Login required');
      const p = jwt.verify(t, config.jwtSecret, { algorithms: ['HS256'], audience: 'admin', issuer: 'botatos' });
      if (p.sub !== config.adminEmail) throw new Error('x');
      next();
    } catch (e) { next(e instanceof HttpError ? e : new HttpError(401, 'UNAUTHORIZED', 'Login required')); }
  }

  adm.post('/login', limit('admin-ip', 10, 15 * MIN, byIp), wrap(async (req, res) => {
    const b = req.body || {};
    if (req.headers['x-requested-with'] !== 'dashboard') throw new HttpError(403, 'FORBIDDEN', 'Bad request origin');
    const emailOk = typeof b.email === 'string' && safeEq(b.email.trim().toLowerCase(), config.adminEmail);
    let passOk = false;
    if (typeof b.password === 'string' && b.password.length < 200) {
      passOk = config.adminPasswordHash ? await bcrypt.compare(b.password, config.adminPasswordHash) : safeEq(b.password, config.adminPassword);
    }
    if (!emailOk || !passOk) throw new HttpError(401, 'INVALID_CREDENTIALS', 'Wrong email or password.');
    const t = jwt.sign({}, config.jwtSecret, { algorithm: 'HS256', subject: config.adminEmail, audience: 'admin', issuer: 'botatos', expiresIn: '2h' });
    res.cookie('adm', t, adminCookie);
    res.json({ ok: true });
  }));
  adm.post('/logout', (req, res) => { res.clearCookie('adm', { path: '/' }); res.json({ ok: true }); });

  adm.use(adminAuth);
  adm.get('/me', (req, res) => res.json({ ok: true, email: config.adminEmail }));
  adm.get('/meta', (req, res) => res.json({ ok: true, games, version: require('../package.json').version }));
  adm.get('/users', wrap(async (req, res) => res.json({ ok: true, users: (await store.listUsers()).map(adminView) })));

  function applyExpiry(b, target) {
    if (b.permanent === true) { target.permanent = true; target.expiresAt = null; }
    else if (b.permanent === false || b.expiresAt != null) {
      if (b.expiresAt == null) throw new HttpError(400, 'INVALID_INPUT', 'expiresAt is required when not permanent');
      target.permanent = false; target.expiresAt = parseDate(b.expiresAt);
    }
  }

  adm.post('/users', wrap(async (req, res) => {
    const b = req.body || {};
    const doc = {
      email: normEmail(b.email),
      passwordHash: await bcrypt.hash(checkPassword(b.password), 12),
      storeName: normStore(b.storeName),
      games: normGames(b.games || []),
      permanent: false, expiresAt: null,
      disabled: false,
      note: typeof b.note === 'string' ? b.note.slice(0, 300) : '',
      createdAt: new Date(),
    };
    if (b.permanent === undefined && b.expiresAt == null) throw new HttpError(400, 'INVALID_INPUT', 'Set permanent or expiresAt');
    applyExpiry(b, doc);
    try { const u = await store.createUser(doc); res.status(201).json({ ok: true, user: adminView(u) }); }
    catch (e) { if (e.code === 'DUP') throw new HttpError(409, 'EMAIL_EXISTS', 'An account with this email already exists.'); throw e; }
  }));

  adm.patch('/users/:id', wrap(async (req, res) => {
    const b = req.body || {};
    const u = await store.getUserById(req.params.id);
    if (!u) throw new HttpError(404, 'NOT_FOUND', 'No such account');
    const set = {}; const unset = {};
    let kick = false;
    if (b.email !== undefined) { set.email = normEmail(b.email); kick = true; }
    if (b.storeName !== undefined) { set.storeName = normStore(b.storeName); kick = true; }
    if (b.games !== undefined) set.games = normGames(b.games);
    if (b.note !== undefined) set.note = String(b.note).slice(0, 300);
    if (b.disabled !== undefined) { set.disabled = !!b.disabled; if (b.disabled) kick = true; }
    if (b.password) { set.passwordHash = await bcrypt.hash(checkPassword(b.password), 12); set.passwordChangedAt = new Date(); unset.reset = ''; kick = true; }
    applyExpiry(b, set);
    if (kick) unset.activeSession = '';
    try { const nu = await store.updateUser(u.id, set, unset); res.json({ ok: true, user: adminView(nu) }); }
    catch (e) { if (e.code === 'DUP' || e.code === 11000) throw new HttpError(409, 'EMAIL_EXISTS', 'An account with this email already exists.'); throw e; }
  }));

  adm.post('/users/:id/logout', wrap(async (req, res) => {
    const u = await store.getUserById(req.params.id);
    if (!u) throw new HttpError(404, 'NOT_FOUND', 'No such account');
    await store.clearSession(u.id);
    res.json({ ok: true });
  }));

  adm.delete('/users/:id', wrap(async (req, res) => {
    if (!(await store.deleteUser(req.params.id))) throw new HttpError(404, 'NOT_FOUND', 'No such account');
    res.json({ ok: true });
  }));

  app.use('/admin/api', adm);

  // ---------- dashboard (static, same origin) ----------
  const dir = path.join(__dirname, 'dashboard');
  const files = { '/admin': ['admin.html', 'text/html; charset=utf-8'], '/admin/app.js': ['app.js', 'application/javascript; charset=utf-8'], '/admin/style.css': ['style.css', 'text/css; charset=utf-8'] };
  for (const [route, [file, type]] of Object.entries(files)) {
    app.get(route, (req, res) => {
      res.setHeader('Content-Type', type);
      res.setHeader('Cache-Control', 'no-store');
      res.send(fs.readFileSync(path.join(dir, file)));
    });
  }
  const assets = { 'mark.svg': 'image/svg+xml', 'lockup-on-dark.svg': 'image/svg+xml', 'lockup-on-light.svg': 'image/svg+xml', 'favicon.ico': 'image/x-icon', 'favicon-32.png': 'image/png', 'Sora-Medium.woff2': 'font/woff2', 'Sora-ExtraBold.woff2': 'font/woff2' };
  app.get('/admin/assets/:name', (req, res) => { // logo, favicon and fonts of the dashboard (fixed list, no path from the user)
    const type = Object.prototype.hasOwnProperty.call(assets, req.params.name) && assets[req.params.name];
    if (!type) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Not found' });
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(fs.readFileSync(path.join(dir, 'assets', req.params.name)));
  });
  app.get('/favicon.ico', (req, res) => res.redirect('/admin/assets/favicon.ico'));
  app.get('/', (req, res) => res.redirect('/admin'));

  // ---------- errors ----------
  app.use((req, res) => res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Not found' }));
  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err instanceof HttpError) return res.status(err.status).json({ ok: false, code: err.code, message: err.message, ...(err.extra || {}) });
    if (err && err.type === 'entity.parse.failed') return res.status(400).json({ ok: false, code: 'INVALID_INPUT', message: 'Invalid JSON' });
    console.error('unhandled:', err && err.message);
    res.status(500).json({ ok: false, code: 'SERVER_ERROR', message: 'Server error' });
  });

  return app;
}

module.exports = { createApp };
