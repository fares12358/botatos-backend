'use strict';
const { createTelegram, formatOffer, CHAT_ID } = require('./telegram');
const { createDiscord, parseWebhook, maskWebhook, offerPayload, testPayload } = require('./discord');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { buildCatalog, normEntry, seedFile, sectionsFile, SLUG_RE, SECTIONS, LABELS } = require('./games');
const { HEX64, VERSION, bundleHash, cleanFiles, diffFiles } = require('./integrity');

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

function createApp({ store, mailer, config, telegram, discord }) {
  telegram = telegram || createTelegram(config);
  discord = discord || createDiscord();
  const catalogFile = config.gamesCatalogPath || seedFile(path.join(__dirname, '..'));
  const sectionsPath = config.gamesSectionsPath || sectionsFile(path.join(__dirname, '..'));
  const getCatalog = async () => buildCatalog(await store.listGames(), catalogFile, config.extraGames, sectionsPath);
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '64kb' }));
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
  // Which kinds of Eldorado listing the account may auto-price (the extension's "Auto pricing" feature). Off until the admin allows it.
  const AP_TYPES = ['items', 'accounts', 'currency', 'topups', 'giftcards'];
  const apFull = (u) => Object.fromEntries(AP_TYPES.map((k) => [k, !!(u && u.autoPricing && u.autoPricing[k] === true)]));
  const normAutoPricing = (v, existing) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new HttpError(400, 'INVALID_INPUT', 'autoPricing must be an object like {items:true}');
    const out = apFull({ autoPricing: existing });
    for (const k of Object.keys(v)) {
      if (!AP_TYPES.includes(k)) throw new HttpError(400, 'INVALID_INPUT', `unknown listing type: ${k}`);
      if (typeof v[k] !== 'boolean') throw new HttpError(400, 'INVALID_INPUT', `autoPricing.${k} must be true or false`);
      out[k] = v[k];
    }
    return out;
  };

  // ---------- permissions: Boost / Items / Top-ups ----------
  // perms = { boost:{enabled, games:[slug]}, items:{...}, topups:{...} }. Accounts made before this (no perms): Boost on with their games,
  // Items / Top-ups on only where auto pricing was allowed, for every game of that section (games not stored = "all", allGames=true).
  const sectionSlugs = (cat, sec) => cat.list.filter((g) => (g.sections || ['boost']).includes(sec)).map((g) => g.slug);
  // Item importer: not a game section, just on/off and a daily number (default off, 100 a day).
  const importerOf = (u) => { const r = u && u.perms && u.perms.importer; return { enabled: !!r && r.enabled === true, games: r && Array.isArray(r.games) ? [...r.games] : [], perDay: r && Number.isInteger(r.perDay) && r.perDay >= 1 && r.perDay <= 1000 ? r.perDay : 100 }; };
  function permsOf(u, cat) {
    const ap = apFull(u), p = u && u.perms, out = {};
    for (const s of SECTIONS) {
      const raw = p && p[s];
      if (raw) out[s] = { enabled: raw.enabled === true, games: Array.isArray(raw.games) ? [...raw.games] : sectionSlugs(cat, s), allGames: !Array.isArray(raw.games) };
      else if (s === 'boost') out[s] = { enabled: true, games: [...((u && u.games) || [])], allGames: false };
      else out[s] = { enabled: ap[s] === true, games: sectionSlugs(cat, s), allGames: true };
    }
    out.importer = importerOf(u);
    return out;
  }
  const blankPerms = () => ({ importer: { enabled: false, perDay: 100, games: [] }, boost: { enabled: true, games: [], allGames: false }, items: { enabled: false, games: [], allGames: false }, topups: { enabled: false, games: [], allGames: false } });
  // v = {boost:{enabled?, games?}, ...}; cur = the resolved perms to start from. Games must exist AND carry that section's label (or be held already).
  function applyPerms(v, cur, cat) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new HttpError(400, 'INVALID_INPUT', 'permissions must be an object like {boost:{enabled:true,games:[...]}}');
    const out = JSON.parse(JSON.stringify(cur));
    for (const s of Object.keys(v)) {
      if (s === 'importer') {
        const x = v[s]; if (!x || typeof x !== 'object' || Array.isArray(x)) throw new HttpError(400, 'INVALID_INPUT', 'permissions.importer must be an object');
        if (x.enabled !== undefined) { if (typeof x.enabled !== 'boolean') throw new HttpError(400, 'INVALID_INPUT', 'permissions.importer.enabled must be true or false'); out.importer.enabled = x.enabled; }
        if (x.perDay !== undefined) { if (!Number.isInteger(x.perDay) || x.perDay < 1 || x.perDay > 1000) throw new HttpError(400, 'INVALID_INPUT', 'permissions.importer.perDay must be a whole number from 1 to 1000'); out.importer.perDay = x.perDay; }
        if (x.games !== undefined) {
          if (!Array.isArray(x.games) || x.games.length > 1000) throw new HttpError(400, 'INVALID_INPUT', 'permissions.importer.games must be an array');
          const had = new Set(cur.importer.games), list = [...new Set(x.games.map((g) => String(g).trim().toLowerCase()))];
          for (const g of list) { const e = cat.bySlug.get(g); if (!had.has(g) && !(e && (e.sections || []).includes('importer'))) throw new HttpError(400, 'INVALID_INPUT', `game "${g}" is not supported by the importer`); }
          out.importer.games = list;
        }
        continue;
      }
      if (!SECTIONS.includes(s)) throw new HttpError(400, 'INVALID_INPUT', `unknown section: ${s}`);
      const x = v[s]; if (!x || typeof x !== 'object' || Array.isArray(x)) throw new HttpError(400, 'INVALID_INPUT', `permissions.${s} must be an object`);
      if (x.enabled !== undefined) { if (typeof x.enabled !== 'boolean') throw new HttpError(400, 'INVALID_INPUT', `permissions.${s}.enabled must be true or false`); out[s].enabled = x.enabled; }
      if (x.games !== undefined) {
        if (!Array.isArray(x.games) || x.games.length > 1000) throw new HttpError(400, 'INVALID_INPUT', `permissions.${s}.games must be an array`);
        const had = new Set(cur[s].games), list = [...new Set(x.games.map((g) => String(g).trim().toLowerCase()))];
        for (const g of list) { const e = cat.bySlug.get(g); if (!had.has(g) && !(e && (e.sections || ['boost']).includes(s))) throw new HttpError(400, 'INVALID_INPUT', `game "${g}" is not available for ${s}`); }
        out[s].games = list; out[s].allGames = false;
      }
    }
    return out;
  }
  // the DB fields that follow from the perms (the old fields stay in step for older code)
  const permFields = (P, u) => ({
    perms: { ...Object.fromEntries(SECTIONS.map((s) => [s, { enabled: P[s].enabled, games: P[s].games }])), importer: { enabled: P.importer.enabled, perDay: P.importer.perDay, games: P.importer.games } },
    games: P.boost.games,
    autoPricing: { ...apFull(u), items: P.items.enabled, topups: P.topups.enabled },
  });
  const sameStore = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  // Account games are catalog slugs. Values already on the account stay valid even if the catalog no longer has them.
  const normGames = async (v, existing = []) => {
    if (!Array.isArray(v) || v.length > 500) throw new HttpError(400, 'INVALID_INPUT', 'games must be an array');
    const cat = await getCatalog(); const had = new Set(existing);
    const out = [...new Set(v.map((g) => String(g).trim().toLowerCase()))];
    for (const g of out) if (!cat.bySlug.has(g) && !had.has(g)) throw new HttpError(400, 'INVALID_INPUT', `unknown game: ${g}`);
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

  // History of why a session ended (shown in the dashboard history), so "logged out by itself" can be explained.
  const ended = async (u, reason) => {
    if (!u || !u.activeSession) return;
    try { await store.addEvent({ at: new Date(), type: 'session_end', userId: u.id, email: u.email, storeName: u.storeName, reason, device: u.activeSession.deviceName || '' }); } catch (e) { /* history only */ }
  };

  function normChat(v) {
    const c = String(v == null ? '' : v).trim();
    if (!c) return '';
    if (!CHAT_ID.test(c)) throw new HttpError(400, 'INVALID_INPUT', 'Telegram chat id must be a number (it may start with -)');
    return c;
  }

  function problem(u) {
    if (u.disabled) return new HttpError(403, 'ACCOUNT_DISABLED', 'This account is disabled.');
    if (isExpired(u)) return new HttpError(403, 'SUBSCRIPTION_EXPIRED', 'Subscription has expired.');
    return null;
  }
  // games = slugs (as before); gameIds = Eldorado numeric ids derived from the catalog; gamesDetail for display.
  const profileFor = async (u) => {
    const cat = await getCatalog(); const P = permsOf(u, cat);
    const detail = (slugs) => slugs.map((sl) => cat.bySlug.get(sl)).filter((g) => g && g.id != null).map((g) => ({ id: g.id, slug: g.slug, name: g.name, alias: g.alias || null }));
    const permissions = {};
    for (const s of SECTIONS) { const d = P[s].enabled ? detail(P[s].games) : []; permissions[s] = { enabled: P[s].enabled, allGames: P[s].allGames, gameIds: d.map((g) => g.id), games: d }; }
    { const d = P.importer.enabled ? detail(P.importer.games) : []; permissions.importer = { enabled: P.importer.enabled, perDay: P.importer.perDay, gameIds: d.map((g) => g.id), games: d }; }
    const bs = P.boost.enabled ? P.boost.games : [];
    return {
    email: u.email,
    storeName: u.storeName,
    games: bs,
    gameIds: permissions.boost.gameIds,
    autoPricing: { ...apFull(u), items: P.items.enabled, topups: P.topups.enabled },
    gamesDetail: permissions.boost.games,
    permissions,
    permanent: !!u.permanent,
    expiresAt: u.permanent || !u.expiresAt ? null : new Date(u.expiresAt).toISOString(),
    telegram: !!(telegram.enabled && u.telegramChatId),
    telegramChatId: u.telegramChatId || null,
    discord: !!u.discordWebhook,
    discordWebhook: maskWebhook(u.discordWebhook),
    serverTime: new Date().toISOString(),
    };
  };
  const adminView = (u, cat) => ({
    id: u.id,
    email: u.email,
    storeName: u.storeName,
    games: u.games || [],
    autoPricing: cat ? { ...apFull(u), items: permsOf(u, cat).items.enabled, topups: permsOf(u, cat).topups.enabled } : apFull(u),
    permissions: cat ? permsOf(u, cat) : null,
    legacyPerms: !u.perms,
    unknownGames: cat ? (u.games || []).filter((g) => !cat.bySlug.has(g)) : [],
    permanent: !!u.permanent,
    expiresAt: u.permanent || !u.expiresAt ? null : new Date(u.expiresAt).toISOString().slice(0, 10),
    expired: isExpired(u),
    disabled: !!u.disabled,
    note: u.note || '',
    telegramChatId: u.telegramChatId || '',
    discord: !!u.discordWebhook,
    banned: !!(u.banned && u.banned.active),
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt || null,
    device: u.activeSession
      ? { name: u.activeSession.deviceName, since: u.activeSession.createdAt, lastSeen: u.activeSession.lastSeen, ip: u.activeSession.ip }
      : null,
  });


  // ---------- integrity / bans ----------
  const BAN_MSG = 'This account is banned because the extension files were modified. Contact the admin.';
  const lowerStore = (n) => String(n || '').trim().toLowerCase();
  async function banGate(u) {
    if (u.banned && u.banned.active) throw new HttpError(403, 'ACCOUNT_BANNED', BAN_MSG, { reason: u.banned.reason || 'FILES_CHANGED' });
    const sb = await store.findActiveBanByStore(lowerStore(u.storeName));
    if (sb && sb.id !== u.id) throw new HttpError(403, 'ACCOUNT_BANNED', 'This store is banned. Contact the admin.', { reason: 'STORE_BANNED' });
  }
  async function banUser(u, info) {
    const now = new Date();
    const banned = {
      active: true, reason: 'FILES_CHANGED', at: now, version: info.version, claimedHash: info.hash, files: info.files,
      where: info.where, ip: info.ip || '', deviceName: info.deviceName || '', storeName: u.storeName, storeNameLower: lowerStore(u.storeName),
      seen: false, reviewed: false,
    };
    await store.updateUser(u.id, { banned }, { activeSession: '', resume: '' });
    await store.addEvent({ at: now, type: 'ban', userId: u.id, email: u.email, storeName: u.storeName, reason: 'FILES_CHANGED', version: info.version, files: info.files, where: info.where });
    throw new HttpError(403, 'ACCOUNT_BANNED', BAN_MSG, { reason: 'FILES_CHANGED' });
  }
  // input = body.integrity = { version, hash, files? }. Missing/unknown version never bans.
  async function integrityGate(u, input, where, req, deviceName) {
    if (config.integrityMode === 'off') return;
    const i = input;
    if (!i || typeof i !== 'object' || typeof i.version !== 'string' || !VERSION.test(i.version) || typeof i.hash !== 'string' || !HEX64.test(i.hash)) {
      throw new HttpError(400, 'INTEGRITY_REQUIRED', 'Send integrity {version, hash, files} (update the extension).');
    }
    let files = null;
    if (i.files != null) { files = cleanFiles(i.files); if (!files) throw new HttpError(400, 'INTEGRITY_REQUIRED', 'Invalid integrity.files'); }
    const rel = await store.getRelease(i.version);
    if (!rel) throw new HttpError(409, 'VERSION_UNKNOWN', 'This extension version is not registered. Update the extension or contact the admin.', { version: i.version });
    const bad = i.hash !== rel.hash || (files && bundleHash(files) !== rel.hash);
    if (!bad) return;
    const changed = files ? diffFiles(rel.files, files).slice(0, 30) : [];
    await banUser(u, { version: i.version, hash: i.hash, files: changed, where, ip: req.ip, deviceName });
  }


  // ---------- forced update ----------
  const verKey = (v) => String(v).split(/[.+_-]/).map((x) => (/^\d+$/.test(x) ? [0, Number(x)] : [-1, x]));
  function cmpVer(a, b) {
    const A = verKey(a), B = verKey(b);
    for (let i = 0; i < Math.max(A.length, B.length); i++) {
      const x = A[i] || [0, 0], y = B[i] || [0, 0];
      if (x[0] !== y[0]) return x[0] - y[0];
      if (x[1] < y[1]) return -1; if (x[1] > y[1]) return 1;
    }
    return 0;
  }
  // Newest registered release + `allowedOlder` before it (semver order) may be used. forceUpdate off = every registered version.
  async function versionPolicy() {
    const st = (await store.getSettings()) || {};
    const forceUpdate = !!st.forceUpdate;
    const allowedOlder = Number.isInteger(st.allowedOlder) ? st.allowedOlder : 5;
    const versions = (await store.listReleases()).map((r) => r.version).sort((a, b) => cmpVer(b, a));
    const allowed = forceUpdate ? versions.slice(0, allowedOlder + 1) : versions;
    return { forceUpdate, allowedOlder, versions, allowed, latest: versions[0] || null, minVersion: allowed[allowed.length - 1] || null };
  }
  // Info for the extension's Updates tab: how far behind is the version it runs (by registered releases), and the cut-off.
  async function releaseInfo(version) {
    const p = await versionPolicy();
    if (!p.latest) return null;
    const known = typeof version === 'string' && p.versions.includes(version);
    return {
      latest: p.latest,
      behind: known ? p.versions.indexOf(version) : 0,
      forced: p.forceUpdate,
      allowedOlder: p.forceUpdate ? p.allowedOlder : null,
      minVersion: p.forceUpdate ? p.minVersion : null,
    };
  }
  const verOf = (b) => (b && b.integrity && typeof b.integrity.version === 'string' ? b.integrity.version.slice(0, 32) : null);
  // Never bans. Unknown versions are handled (and refused) by integrityGate.
  async function updateGate(input) {
    if (!input || typeof input.version !== 'string') return;
    const p = await versionPolicy();
    if (!p.forceUpdate || !p.versions.includes(input.version) || p.allowed.includes(input.version)) return;
    throw new HttpError(403, 'UPDATE_REQUIRED', 'This extension version is too old. Update to the latest version.', { version: input.version, latest: p.latest, minVersion: p.minVersion });
  }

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

  // Starts the session (seat) for u on this device and answers like a login. Also hands out a resume key bound to this device:
  // with it the extension can sign in again by itself when the session was dropped (see /resume). Never used for a new device.
  async function issueSession(u, b, req, deviceName, res) {
    const sid = rand(16);
    const rt = newRefresh(sid);
    const now = new Date();
    const session = {
      sid, deviceId: b.deviceId, deviceName, ip: req.ip || '', createdAt: now, lastSeen: now, version: verOf(b),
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
    const rsec = rand(32);
    await store.updateUser(u.id, { lastLoginAt: now, resume: { hash: sha(rsec), deviceId: b.deviceId, at: now } });
    res.json({ ok: true, accessToken: accessToken(u, sid), expiresIn: config.accessTokenMin * 60, refreshToken: rt.token, resumeKey: `${u.id}.${rsec}`, profile: await profileFor(u), release: await releaseInfo(verOf(b)) });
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

    await banGate(u);
    await integrityGate(u, b.integrity, 'login', req, deviceName);
    await updateGate(b.integrity);

    await issueSession(u, b, req, deviceName, res);
  }));

  // Silent sign-in again (no password) for the SAME device that logged in before, after its session was dropped by accident
  // (token mismatch, refresh race, server restart of the seat...). It never works after: an explicit logout, an admin force logout
  // or edit, a password change/reset, a ban, a disabled or expired account, an old version, or when another device holds the seat.
  ext.post('/resume', limit('resume-ip', 30, 15 * MIN, byIp), wrap(async (req, res) => {
    const b = req.body || {};
    const k = typeof b.resumeKey === 'string' && b.resumeKey.length < 200 ? b.resumeKey : '';
    const i = k.indexOf('.');
    const bad = () => new HttpError(401, 'RESUME_INVALID', 'Please log in again.');
    if (i < 1 || typeof b.deviceId !== 'string' || b.deviceId.length < 8 || b.deviceId.length > 100) throw bad();
    const u = await store.getUserById(k.slice(0, i));
    if (!u || !u.resume || u.resume.deviceId !== b.deviceId || !safeEq(sha(k.slice(i + 1)), u.resume.hash)) throw bad();
    const pr = problem(u); if (pr) throw pr;
    if (b.storeName != null && !sameStore(b.storeName, u.storeName)) throw new HttpError(403, 'STORE_MISMATCH', 'This account is not allowed for this Eldorado store.');
    const deviceName = typeof b.deviceName === 'string' ? b.deviceName.slice(0, 80) : 'Chrome';
    await banGate(u);
    await integrityGate(u, b.integrity, 'login', req, deviceName);
    await updateGate(b.integrity);
    await issueSession(u, b, req, deviceName, res);
  }));

  // Heartbeat + entitlement check. Call on start and every few minutes; the bot must stop on any non-200.
  ext.post('/session', limit('session-ip', 240, 15 * MIN, byIp), wrap(async (req, res) => {
    const { user, sid } = await extAuth(req);
    const pr = problem(user); if (pr) { await ended(user, pr.code); await store.clearSession(user.id, sid); throw pr; }
    const b = req.body || {};
    if (b.storeName != null && !sameStore(b.storeName, user.storeName)) {
      throw new HttpError(403, 'STORE_MISMATCH', 'This account is not allowed for this Eldorado store.');
    }
    try {
      await banGate(user);
      await integrityGate(user, b.integrity, 'session', req, user.activeSession && user.activeSession.deviceName);
      await updateGate(b.integrity);
    } catch (e) { if (e instanceof HttpError && (e.code === 'ACCOUNT_BANNED' || e.code === 'UPDATE_REQUIRED')) { await ended(user, e.code); await store.clearSession(user.id, sid); } throw e; }
    await store.updateSessionIfSid(user.id, sid, { lastSeen: new Date(), ip: req.ip || '', ...(verOf(b) ? { version: verOf(b) } : {}) });
    res.json({ ok: true, profile: await profileFor(user), release: await releaseInfo(verOf(b)) });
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
    const pr = problem(u); if (pr) { await ended(u, pr.code); await store.clearSession(u.id, sid); throw pr; }
    const rt = newRefresh(sid);
    const ok = await store.updateSessionIfSid(u.id, sid, { refreshHash: rt.hash, refreshExpiresAt: refreshExpiry(), lastSeen: new Date() });
    if (!ok) throw new HttpError(401, 'SESSION_REPLACED', 'Session is no longer active.');
    res.json({ ok: true, accessToken: accessToken(u, sid), expiresIn: config.accessTokenMin * 60, refreshToken: rt.token, profile: await profileFor(u), release: await releaseInfo((u.activeSession && u.activeSession.version) || verOf(req.body)) });
  }));

  ext.post('/logout', wrap(async (req, res) => {
    try {
      const { user, sid } = await extAuth(req, { allowExpired: true });
      await ended(user, 'LOGOUT_BY_EXTENSION'); await store.clearSession(user.id, sid); await store.updateUser(user.id, {}, { resume: '' });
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
    await ended(u, 'PASSWORD_RESET'); await store.updateUser(u.id, { passwordHash, passwordChangedAt: new Date() }, { reset: '', activeSession: '', resume: '' });
    res.json({ ok: true, message: 'Password updated. Log in with the new password.' });
  }));

  // Change the password while logged in: the current password is checked, this device stays signed in (the seat, tokens and resume key are kept).
  // Wrong current passwords are counted per account (8 per 15 minutes), on top of the per-IP limit.
  ext.post('/password', limit('pw-ip', 30, 15 * MIN, byIp), wrap(async (req, res) => {
    const { user } = await extAuth(req);
    const pr = problem(user); if (pr) throw pr;
    const b = req.body || {};
    if (typeof b.currentPassword !== 'string' || !b.currentPassword) throw new HttpError(400, 'INVALID_INPUT', 'Type your current password.');
    const newPassword = checkPassword(b.newPassword, 'newPassword');
    if ((await store.rateHit('pw-user:' + user.id, 15 * MIN)) > 8) throw new HttpError(429, 'RATE_LIMITED', 'Too many attempts. Try again later.');
    if (!(await bcrypt.compare(b.currentPassword, user.passwordHash))) throw new HttpError(403, 'WRONG_PASSWORD', 'The current password is not right.');
    if (newPassword === b.currentPassword) throw new HttpError(400, 'SAME_PASSWORD', 'The new password must be different from the current one.');
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await store.updateUser(user.id, { passwordHash, passwordChangedAt: new Date() }, { reset: '' });
    res.json({ ok: true, message: 'Password changed.' });
  }));

  // Offer notice: the extension sends the details of an offer it really sent; the server forwards it to THIS account's chat
  // through the one shared bot. A Telegram problem never touches the session.
  ext.post('/notify/offer', limit('notify-ip', 120, 15 * MIN, byIp), wrap(async (req, res) => {
    const { user } = await extAuth(req);
    const pr = problem(user); if (pr) throw pr;
    if (!permsOf(user, await getCatalog()).boost.enabled) throw new HttpError(403, 'PERMISSION_DENIED', 'This account may not use the Boost section.', { section: 'boost' });
    const tgOn = telegram.enabled && !!user.telegramChatId, dcOn = !!user.discordWebhook;
    if (!tgOn && !dcOn) return res.json({ ok: true, sent: false, reason: dcOn || telegram.enabled ? 'NO_CHAT_ID' : 'TELEGRAM_OFF' });
    const [tg, dc] = await Promise.all([
      tgOn ? telegram.send(user.telegramChatId, formatOffer(req.body)) : null,
      dcOn ? discord.send(user.discordWebhook, offerPayload(req.body)) : null,
    ]);
    if (tg && !tg.ok) console.error('telegram send failed:', tg.status, tg.description || '');
    if (dc && !dc.ok) console.error('discord send failed:', dc.status, dc.description || '');
    const channels = { telegram: tg ? tg.ok : null, discord: dc ? dc.ok : null };
    if (!channels.telegram && !channels.discord) {
      const code = tg && !tg.ok ? 'TELEGRAM_FAILED' : 'DISCORD_FAILED';
      return res.status(502).json({ ok: false, code, channels, message: code === 'TELEGRAM_FAILED' ? 'Telegram did not accept the message. Check the chat id and that the user pressed Start on the bot.' : 'Discord did not accept the message. Check that the webhook still exists.' });
    }
    res.json({ ok: true, sent: true, channels });
  }));

  // The user sets or clears their own Discord webhook URL (create it in Discord: channel settings > Integrations > Webhooks).
  ext.post('/discord', limit('dc-ip', 60, 15 * MIN, byIp), wrap(async (req, res) => {
    const { user } = await extAuth(req);
    const pr = problem(user); if (pr) throw pr;
    const v = req.body && req.body.webhookUrl;
    const c = v == null ? '' : String(v).trim();
    const w = c ? parseWebhook(c) : null;
    if (c && !w) throw new HttpError(400, 'INVALID_WEBHOOK', 'This is not a Discord webhook URL (https://discord.com/api/webhooks/...).');
    const nu = w ? await store.updateUser(user.id, { discordWebhook: w.url }) : await store.updateUser(user.id, {}, { discordWebhook: '' });
    res.json({ ok: true, profile: await profileFor(nu || user) });
  }));

  ext.post('/discord/test', limit('dc-test-ip', 20, 15 * MIN, byIp), wrap(async (req, res) => {
    const { user } = await extAuth(req);
    const pr = problem(user); if (pr) throw pr;
    if (!user.discordWebhook) return res.json({ ok: true, sent: false, reason: 'NO_WEBHOOK' });
    const r = await discord.send(user.discordWebhook, testPayload(user.storeName));
    if (!r.ok) { console.error('discord test failed:', r.status, r.description || ''); return res.status(502).json({ ok: false, code: 'DISCORD_FAILED', message: 'Discord did not accept the message. Check that the webhook still exists.' }); }
    res.json({ ok: true, sent: true });
  }));

  // The user sets or clears their own chat id (the admin can too).
  ext.post('/telegram', limit('tg-ip', 60, 15 * MIN, byIp), wrap(async (req, res) => {
    const { user } = await extAuth(req);
    const pr = problem(user); if (pr) throw pr;
    const v = req.body && req.body.chatId;
    const c = v == null ? '' : String(v).trim();
    if (c && !CHAT_ID.test(c)) throw new HttpError(400, 'INVALID_CHAT_ID', 'The chat id is a number (it may start with -).');
    const nu = c ? await store.updateUser(user.id, { telegramChatId: c }) : await store.updateUser(user.id, {}, { telegramChatId: '' });
    res.json({ ok: true, profile: await profileFor(nu || { ...user, telegramChatId: c || undefined }) });
  }));

  ext.post('/telegram/test', limit('tg-test-ip', 20, 15 * MIN, byIp), wrap(async (req, res) => {
    const { user } = await extAuth(req);
    const pr = problem(user); if (pr) throw pr;
    if (!telegram.enabled) return res.json({ ok: true, sent: false, reason: 'TELEGRAM_OFF' });
    if (!user.telegramChatId) return res.json({ ok: true, sent: false, reason: 'NO_CHAT_ID' });
    const r = await telegram.send(user.telegramChatId, 'Test message from Autorado_Boost. Offers will arrive here.');
    if (!r.ok) { console.error('telegram test failed:', r.status, r.description || ''); return res.status(502).json({ ok: false, code: 'TELEGRAM_FAILED', message: 'Telegram did not accept the message. Press Start on the bot first and check the chat id.' }); }
    res.json({ ok: true, sent: true });
  }));

  // Telegram webhook (set it once: setWebhook url=https://<host>/api/telegram/webhook/<TELEGRAM_WEBHOOK_SECRET>).
  // Whoever writes to the bot gets their chat id back, so the admin can paste it on the account.
  app.post('/api/telegram/webhook/:secret', wrap(async (req, res) => {
    const sec = config.telegramWebhookSecret;
    const a = Buffer.from(String(req.params.secret)), b = Buffer.from(sec);
    if (!telegram.enabled || !sec || a.length !== b.length || !require('crypto').timingSafeEqual(a, b)) return res.status(404).json({ ok: false, code: 'NOT_FOUND', message: 'Not found' });
    const m = req.body && req.body.message;
    if (m && m.chat && m.chat.id != null && m.chat.type === 'private') {
      await telegram.send(m.chat.id, 'Your chat id is <code>' + String(m.chat.id).replace(/[^0-9-]/g, '') + '</code>\nGive it to the admin so offers are sent here.');
    }
    res.json({ ok: true });
  }));

  app.use('/api/auth', ext);
  app.get('/api/health', (req, res) => res.json({ ok: true }));


  // Same payload as dist/integrity.json: { version, hash, files }. Idempotent for identical content; never overwrites.
  async function registerRelease(b) {
    if (typeof b.version !== 'string' || !VERSION.test(b.version)) throw new HttpError(400, 'INVALID_INPUT', 'invalid version');
    const files = cleanFiles(b.files);
    if (!files) throw new HttpError(400, 'INVALID_INPUT', 'files must map path to sha256 hex');
    if (typeof b.hash !== 'string' || b.hash !== bundleHash(files)) throw new HttpError(400, 'INVALID_INPUT', 'hash does not match files');
    const doc = { version: b.version, hash: b.hash, files, note: typeof b.note === 'string' ? b.note.slice(0, 200) : '', createdAt: new Date() };
    try { await store.putRelease(doc); return { created: true, doc }; }
    catch (e) {
      if (e.code !== 'DUP') throw e;
      const cur = await store.getRelease(b.version);
      if (cur && cur.hash === b.hash) return { created: false, doc: cur };
      throw new HttpError(409, 'VERSION_EXISTS', 'This version is already registered with different files. Delete it first or bump the version.');
    }
  }
  // Machine endpoint for a release script: header X-Release-Key must equal RELEASE_KEY (disabled when unset).
  app.post('/api/release/register', limit('release-ip', 20, 15 * MIN, byIp), wrap(async (req, res) => {
    const k = req.headers['x-release-key'];
    if (!config.releaseKey || typeof k !== 'string' || !safeEq(k, config.releaseKey)) throw new HttpError(401, 'UNAUTHORIZED', 'Bad release key');
    const r = await registerRelease(req.body || {});
    res.status(r.created ? 201 : 200).json({ ok: true, created: r.created });
  }));

  // ---------- admin ----------
  const adm = express.Router();
  // Sliding session: a token lives 12 h and is renewed on use once less than 6 h are left, up to 7 days after the real login.
  const ADMIN_TTL = 12 * 60 * MIN, ADMIN_RENEW = 6 * 60 * MIN, ADMIN_MAX = 7 * 24 * 60 * MIN;
  const adminCookie = { httpOnly: true, sameSite: 'strict', secure: config.isProd, path: '/', maxAge: ADMIN_TTL };
  const adminToken = (t0, creds) => jwt.sign({ t0, ep: creds.epoch }, config.jwtSecret, { algorithm: 'HS256', subject: creds.email, audience: 'admin', issuer: 'botatos', expiresIn: Math.floor(ADMIN_TTL / 1000) });

  async function adminAuth(req, res, next) {
    try {
      if (req.method !== 'GET' && req.headers['x-requested-with'] !== 'dashboard') throw new HttpError(403, 'FORBIDDEN', 'Bad request origin');
      const t = req.cookies && req.cookies.adm;
      if (!t) throw new HttpError(401, 'UNAUTHORIZED', 'Login required');
      const p = jwt.verify(t, config.jwtSecret, { algorithms: ['HS256'], audience: 'admin', issuer: 'botatos' });
      const creds = await adminCreds();
      if (p.sub !== creds.email || (Number(p.ep) || 0) !== creds.epoch) throw new Error('x'); // email or password changed: older sessions end
      const t0 = Number(p.t0) || p.iat * 1000;
      if (p.exp * 1000 - Date.now() < ADMIN_RENEW && Date.now() - t0 < ADMIN_MAX) res.cookie('adm', adminToken(t0, creds), adminCookie);
      req.adminCreds = creds;
      next();
    } catch (e) { next(e instanceof HttpError ? e : new HttpError(401, 'UNAUTHORIZED', 'Login required')); }
  }

  // Admin email/password: the values in the database (set from the dashboard) win; .env is the starting point and the fallback.
  async function adminCreds() {
    const st = (await store.getSettings()) || {};
    return { email: st.adminEmail || config.adminEmail, hash: st.adminPasswordHash || '', epoch: Number(st.adminEpoch) || 0 };
  }
  async function adminPassOk(creds, pw) {
    if (typeof pw !== 'string' || !pw || pw.length > 200) return false;
    if (creds.hash) return bcrypt.compare(pw, creds.hash);
    return config.adminPasswordHash ? bcrypt.compare(pw, config.adminPasswordHash) : safeEq(pw, config.adminPassword);
  }
  adm.post('/login', limit('admin-ip', 10, 15 * MIN, byIp), wrap(async (req, res) => {
    const b = req.body || {};
    if (req.headers['x-requested-with'] !== 'dashboard') throw new HttpError(403, 'FORBIDDEN', 'Bad request origin');
    const creds = await adminCreds();
    const emailOk = typeof b.email === 'string' && safeEq(b.email.trim().toLowerCase(), creds.email);
    const passOk = await adminPassOk(creds, b.password);
    if (!emailOk || !passOk) throw new HttpError(401, 'INVALID_CREDENTIALS', 'Wrong email or password.');
    res.cookie('adm', adminToken(Date.now(), creds), adminCookie);
    res.json({ ok: true });
  }));
  adm.post('/logout', (req, res) => { res.clearCookie('adm', { path: '/' }); res.json({ ok: true }); });

  adm.use(adminAuth);
  adm.get('/me', (req, res) => res.json({ ok: true, email: req.adminCreds.email }));
  // Change the admin email and/or password. Needs the current password. Other admin sessions end; this one continues.
  adm.patch('/account', limit('admin-acct', 10, 15 * MIN, byIp), wrap(async (req, res) => {
    const b = req.body || {}; const creds = req.adminCreds;
    if (!(await adminPassOk(creds, b.currentPassword))) throw new HttpError(401, 'INVALID_CREDENTIALS', 'The current password is wrong.');
    const set = {};
    if (b.email !== undefined && String(b.email).trim() !== '') {
      const e = normEmail(b.email); if (e !== creds.email) set.adminEmail = e;
    }
    if (b.newPassword !== undefined && b.newPassword !== '') set.adminPasswordHash = await bcrypt.hash(checkPassword(b.newPassword, 'newPassword'), 12);
    if (!Object.keys(set).length) throw new HttpError(400, 'INVALID_INPUT', 'Nothing to change.');
    set.adminEpoch = creds.epoch + 1;
    await store.setSettings(set);
    const nc = await adminCreds();
    res.cookie('adm', adminToken(Date.now(), nc), adminCookie);
    res.json({ ok: true, email: nc.email });
  }));
  adm.get('/meta', wrap(async (req, res) => res.json({ ok: true, games: (await getCatalog()).list, version: require('../package.json').version, telegram: telegram.enabled })));
  adm.get('/users', wrap(async (req, res) => { const cat = await getCatalog(); res.json({ ok: true, users: (await store.listUsers()).map((u) => adminView(u, cat)) }); }));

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
      permanent: false, expiresAt: null,
      disabled: false,
      note: typeof b.note === 'string' ? b.note.slice(0, 300) : '',
      ...(normChat(b.telegramChatId) ? { telegramChatId: normChat(b.telegramChatId) } : {}),
      createdAt: new Date(),
    };
    if (b.permanent === undefined && b.expiresAt == null) throw new HttpError(400, 'INVALID_INPUT', 'Set permanent or expiresAt');
    applyExpiry(b, doc);
    // new accounts: Boost on, Items / Top-ups off, no games, until the admin says otherwise
    const cat = await getCatalog(); let P = blankPerms();
    if (b.games !== undefined) P.boost.games = await normGames(b.games);
    const ap = b.autoPricing !== undefined ? normAutoPricing(b.autoPricing) : null;
    if (ap) { P.items.enabled = ap.items; P.topups.enabled = ap.topups; }
    if (b.permissions !== undefined) P = applyPerms(b.permissions, P, cat);
    Object.assign(doc, permFields(P, { autoPricing: ap || {} }));
    try { const u = await store.createUser(doc); res.status(201).json({ ok: true, user: adminView(u, await getCatalog()) }); }
    catch (e) { if (e.code === 'DUP') throw new HttpError(409, 'EMAIL_EXISTS', 'An account with this email already exists.'); throw e; }
  }));

  adm.patch('/users/:id', wrap(async (req, res) => {
    const b = req.body || {};
    const u = await store.getUserById(req.params.id);
    if (!u) throw new HttpError(404, 'NOT_FOUND', 'No such account');
    const set = {}; const unset = {};
    let kick = false;   // full logout: no silent sign-in afterwards (disable, password)
    let drop = false;   // the seat is dropped but the resume key stays: the extension signs in again by itself (store is re-checked by /resume)
    // The dashboard sends the whole form, so email and store are present even when unchanged. Only a real change counts.
    if (b.email !== undefined) { const e = normEmail(b.email); if (e !== u.email) { set.email = e; drop = true; } }
    if (b.storeName !== undefined) { const sn = normStore(b.storeName); if (sn !== u.storeName) { set.storeName = sn; drop = true; } }
    // permissions (Boost / Items / Top-ups). The old fields games and autoPricing still work and feed the same perms. No logout: the extension picks it up on its next check.
    if (b.games !== undefined || b.autoPricing !== undefined || b.permissions !== undefined) {
      const cat = await getCatalog(); let P = permsOf(u, cat);
      if (b.games !== undefined) { P.boost.games = await normGames(b.games, u.games || []); P.boost.allGames = false; }
      const ap = b.autoPricing !== undefined ? normAutoPricing(b.autoPricing, u.autoPricing) : null;
      if (ap) { P.items.enabled = ap.items; P.topups.enabled = ap.topups; }
      if (b.permissions !== undefined) P = applyPerms(b.permissions, P, cat);
      Object.assign(set, permFields(P, { autoPricing: ap || u.autoPricing }));
    }
    if (b.note !== undefined) set.note = String(b.note).slice(0, 300);
    if (b.telegramChatId !== undefined) { const c = normChat(b.telegramChatId); if (c) set.telegramChatId = c; else unset.telegramChatId = ''; }
    if (b.disabled !== undefined) { set.disabled = !!b.disabled; if (b.disabled) kick = true; }
    if (b.password) { set.passwordHash = await bcrypt.hash(checkPassword(b.password), 12); set.passwordChangedAt = new Date(); unset.reset = ''; kick = true; }
    applyExpiry(b, set);
    if (kick) { await ended(u, 'ADMIN_EDIT'); unset.activeSession = ''; unset.resume = ''; }
    else if (drop) { await ended(u, 'ADMIN_EDIT'); unset.activeSession = ''; }
    try { const nu = await store.updateUser(u.id, set, unset); res.json({ ok: true, user: adminView(nu, await getCatalog()) }); }
    catch (e) { if (e.code === 'DUP' || e.code === 11000) throw new HttpError(409, 'EMAIL_EXISTS', 'An account with this email already exists.'); throw e; }
  }));

  adm.post('/users/:id/logout', wrap(async (req, res) => {
    const u = await store.getUserById(req.params.id);
    if (!u) throw new HttpError(404, 'NOT_FOUND', 'No such account');
    await ended(u, 'ADMIN_FORCE_LOGOUT'); await store.clearSession(u.id); await store.updateUser(u.id, {}, { resume: '' });
    res.json({ ok: true });
  }));

  adm.post('/users/:id/telegram-test', wrap(async (req, res) => {
    const u = await store.getUserById(req.params.id);
    if (!u) throw new HttpError(404, 'NOT_FOUND', 'No such account');
    if (!telegram.enabled) throw new HttpError(400, 'TELEGRAM_OFF', 'TELEGRAM_BOT_TOKEN is not set on the server.');
    if (!u.telegramChatId) throw new HttpError(400, 'NO_CHAT_ID', 'This account has no Telegram chat id.');
    const r = await telegram.send(u.telegramChatId, 'Test message from Autorado_Boost. Offers for <b>' + String(u.storeName).replace(/[<>&]/g, '') + '</b> will arrive here.');
    if (!r.ok) throw new HttpError(502, 'TELEGRAM_FAILED', 'Telegram refused: ' + (r.description || 'error') + '. The user must press Start on the bot first.');
    res.json({ ok: true });
  }));

  adm.delete('/users/:id', wrap(async (req, res) => {
    if (!(await store.deleteUser(req.params.id))) throw new HttpError(404, 'NOT_FOUND', 'No such account');
    res.json({ ok: true });
  }));



  // ----- games catalog (Eldorado game id + name + slug) -----
  // seed: games-catalog.json (read-only file in the repo); entries added/edited here live in MongoDB and override the file.
  async function putGameChecked(entry, { allowSameSlug = true } = {}) {
    const cat = await getCatalog();
    const sameSlug = cat.bySlug.get(entry.slug);
    if (sameSlug && !allowSameSlug) throw new HttpError(409, 'GAME_EXISTS', 'A game with this slug already exists.');
    const sameId = cat.byId.get(entry.id);
    if (sameId && sameId.slug !== entry.slug) throw new HttpError(409, 'GAME_EXISTS', `Game id ${entry.id} already belongs to "${sameId.name}".`);
    await store.putGame({ ...entry, createdAt: new Date() });
    return { entry, updated: !!sameSlug };
  }
  const gameInput = (b) => {
    const e = normEntry({ id: b.id, name: b.name, slug: b.slug, alias: b.alias, sections: b.sections });
    if (!e) throw new HttpError(400, 'INVALID_INPUT', 'id must be a non-negative integer, name 1-80 chars, slug a-z0-9_- (2-32)');
    return e;
  };
  adm.post('/games', wrap(async (req, res) => { const r = await putGameChecked(gameInput(req.body || {}), { allowSameSlug: false }); res.status(201).json({ ok: true, game: r.entry }); }));
  adm.put('/games/:slug', wrap(async (req, res) => {
    const slug = String(req.params.slug).toLowerCase(); const cat = await getCatalog();
    if (!cat.bySlug.has(slug)) throw new HttpError(404, 'NOT_FOUND', 'No such game');
    const cur = cat.bySlug.get(slug); const b = req.body || {};
    const r = await putGameChecked(gameInput({ id: b.id !== undefined ? b.id : cur.id, name: b.name !== undefined ? b.name : cur.name, slug, alias: b.alias !== undefined ? b.alias : cur.alias, sections: b.sections !== undefined ? b.sections : cur.sections }));
    res.json({ ok: true, game: r.entry });
  }));
  adm.delete('/games/:slug', wrap(async (req, res) => {
    if (!(await store.deleteGame(String(req.params.slug).toLowerCase()))) throw new HttpError(404, 'NOT_FOUND', 'Only games added in the dashboard can be deleted (file entries cannot)');
    res.json({ ok: true });
  }));
  adm.post('/games/import', wrap(async (req, res) => {
    const raw = Array.isArray(req.body) ? req.body : (req.body && req.body.games);
    if (!Array.isArray(raw) || !raw.length || raw.length > 1000) throw new HttpError(400, 'INVALID_INPUT', 'send {games:[{id,name,slug?}]} (1-1000 entries)');
    let added = 0, updated = 0; const skipped = [];
    for (const item of raw) {
      let e = normEntry(item || {});
      if (!e) { skipped.push({ entry: item, reason: 'invalid' }); continue; }
      // an id that is already in the catalog: keep its name and slug, only add the labels (import "Items" or "Top-ups" lists this way)
      const known = (await getCatalog()).byId.get(e.id);
      if (known && known.slug !== e.slug) e = { ...known, sections: LABELS.filter((x) => known.sections.includes(x) || e.sections.includes(x)) };
      else if (known && known.slug === e.slug && !(item && item.sections)) e = { ...known };
      try { const r = await putGameChecked(e); if (r.updated) updated++; else added++; }
      catch (err) { if (err instanceof HttpError) skipped.push({ entry: e, reason: err.code }); else throw err; }
    }
    res.json({ ok: true, added, updated, skipped });
  }));

  // ----- bans -----
  const banView = (u) => ({
    id: u.id, email: u.email, storeName: u.banned.storeName || u.storeName, reason: u.banned.reason, at: u.banned.at,
    version: u.banned.version, files: u.banned.files || [], where: u.banned.where, deviceName: u.banned.deviceName, ip: u.banned.ip,
    seen: !!u.banned.seen, reviewed: !!u.banned.reviewed,
  });
  adm.get('/bans', wrap(async (req, res) => {
    const list = (await store.listBanned()).map(banView);
    res.json({ ok: true, bans: list, unseen: list.filter((b) => !b.seen).length });
  }));
  adm.post('/bans/seen', wrap(async (req, res) => {
    for (const u of await store.listBanned()) if (!u.banned.seen) await store.updateUser(u.id, { 'banned': { ...u.banned, seen: true } });
    res.json({ ok: true });
  }));
  adm.post('/users/:id/unban', wrap(async (req, res) => {
    const u = await store.getUserById(req.params.id);
    if (!u || !u.banned || !u.banned.active) throw new HttpError(404, 'NOT_FOUND', 'Account is not banned');
    await store.updateUser(u.id, { banned: { ...u.banned, active: false, resolution: 'unbanned', resolvedAt: new Date() } });
    await store.addEvent({ at: new Date(), type: 'unban', userId: u.id, email: u.email, storeName: u.storeName, reason: u.banned.reason, version: u.banned.version, files: [] });
    res.json({ ok: true });
  }));
  adm.post('/users/:id/keep-ban', wrap(async (req, res) => {
    const u = await store.getUserById(req.params.id);
    if (!u || !u.banned || !u.banned.active) throw new HttpError(404, 'NOT_FOUND', 'Account is not banned');
    await store.updateUser(u.id, { banned: { ...u.banned, reviewed: true, seen: true } });
    await store.addEvent({ at: new Date(), type: 'keep', userId: u.id, email: u.email, storeName: u.storeName, reason: u.banned.reason, version: u.banned.version, files: [] });
    res.json({ ok: true });
  }));
  adm.get('/events', wrap(async (req, res) => res.json({ ok: true, events: await store.listEvents(Math.min(Number(req.query.limit) || 40, 200)) })));

  // ----- releases (official file hashes per extension version) -----
  const relView = (r) => ({ version: r.version, hash: r.hash, fileCount: Object.keys(r.files || {}).length, createdAt: r.createdAt, note: r.note || '' });
  const policyView = (p) => ({ forceUpdate: p.forceUpdate, allowedOlder: p.allowedOlder, latest: p.latest, minVersion: p.minVersion });
  adm.get('/releases', wrap(async (req, res) => {
    const p = await versionPolicy();
    const list = (await store.listReleases()).sort((a, b) => cmpVer(b.version, a.version))
      .map((r) => ({ ...relView(r), state: r.version === p.latest ? 'latest' : p.allowed.includes(r.version) ? 'allowed' : 'blocked' }));
    res.json({ ok: true, releases: list, policy: policyView(p) });
  }));
  adm.get('/settings', wrap(async (req, res) => res.json({ ok: true, policy: policyView(await versionPolicy()) })));
  adm.put('/settings', wrap(async (req, res) => {
    const b = req.body || {}; const set = {};
    if (b.forceUpdate !== undefined) { if (typeof b.forceUpdate !== 'boolean') throw new HttpError(400, 'INVALID_INPUT', 'forceUpdate must be true or false'); set.forceUpdate = b.forceUpdate; }
    if (b.allowedOlder !== undefined) {
      if (!Number.isInteger(b.allowedOlder) || b.allowedOlder < 0 || b.allowedOlder > 50) throw new HttpError(400, 'INVALID_INPUT', 'allowedOlder must be an integer 0-50');
      set.allowedOlder = b.allowedOlder;
    }
    await store.setSettings(set);
    res.json({ ok: true, policy: policyView(await versionPolicy()) });
  }));
  adm.post('/releases', wrap(async (req, res) => { const r = await registerRelease(req.body || {}); res.status(r.created ? 201 : 200).json({ ok: true, release: relView(r.doc), created: r.created }); }));
  adm.delete('/releases/:version', wrap(async (req, res) => {
    if (!(await store.deleteRelease(req.params.version))) throw new HttpError(404, 'NOT_FOUND', 'No such release');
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
  const assets = { 'mark.svg': 'image/svg+xml', 'lockup-on-dark.svg': 'image/svg+xml', 'lockup-on-light.svg': 'image/svg+xml', 'favicon.ico': 'image/x-icon', 'favicon-32.png': 'image/png', 'Sora-Medium.woff2': 'font/woff2', 'Sora-ExtraBold.woff2': 'font/woff2', 'Figtree.woff2': 'font/woff2' };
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
