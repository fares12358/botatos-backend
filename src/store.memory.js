'use strict';
const crypto = require('crypto');

// In-memory store with the same interface as the Mongo one. Used by tests and `npm start` without Mongo.
function createMemoryStore() {
  const users = new Map();
  const rate = new Map();
  const releases = new Map();
  const events = [];
  let settings = {};
  const games = new Map();
  const clone = (u) => (u ? JSON.parse(JSON.stringify(u), (k, v) => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v) ? new Date(v) : v)) : null);
  const find = (fn) => { for (const u of users.values()) if (fn(u)) return clone(u); return null; };
  return {
    async init() {},
    async getUserById(id) { return clone(users.get(id)); },
    async getUserByEmail(email) { return find((u) => u.email === email); },
    async getUserBySid(sid) { return find((u) => u.activeSession && u.activeSession.sid === sid); },
    async listUsers() { return [...users.values()].map(clone).sort((a, b) => b.createdAt - a.createdAt); },
    async createUser(doc) {
      if ([...users.values()].some((u) => u.email === doc.email)) { const e = new Error('duplicate'); e.code = 'DUP'; throw e; }
      const id = crypto.randomBytes(12).toString('hex');
      users.set(id, { ...clone(doc), id, createdAt: doc.createdAt });
      return clone(users.get(id));
    },
    async updateUser(id, set = {}, unset = {}) {
      const u = users.get(id); if (!u) return null;
      Object.assign(u, clone(set));
      for (const k of Object.keys(unset)) delete u[k];
      return clone(u);
    },
    async deleteUser(id) { return users.delete(id); },
    async claimSession(id, session, idleCutoff) {
      const u = users.get(id); if (!u) return false;
      const s = u.activeSession;
      if (!s || s.deviceId === session.deviceId || (idleCutoff && new Date(s.lastSeen) < idleCutoff)) {
        u.activeSession = clone(session); return true;
      }
      return false;
    },
    async clearSession(id, sid) {
      const u = users.get(id); if (!u || !u.activeSession) return false;
      if (sid && u.activeSession.sid !== sid) return false;
      delete u.activeSession; return true;
    },
    async updateSessionIfSid(id, sid, fields) {
      const u = users.get(id); if (!u || !u.activeSession || u.activeSession.sid !== sid) return false;
      Object.assign(u.activeSession, clone(fields)); return true;
    },
    async rateHit(key, windowMs) {
      const k = key + ':' + Math.floor(Date.now() / windowMs);
      const n = (rate.get(k) || 0) + 1; rate.set(k, n); return n;
    },
    async getRelease(version) { return clone(releases.get(version)); },
    async putRelease(doc) {
      if (releases.has(doc.version)) { const e = new Error('duplicate'); e.code = 'DUP'; throw e; }
      releases.set(doc.version, clone(doc)); return clone(doc);
    },
    async deleteRelease(version) { return releases.delete(version); },
    async listReleases() { return [...releases.values()].map(clone).sort((a, b) => b.createdAt - a.createdAt); },
    async findActiveBanByStore(lower) { return find((u) => u.banned && u.banned.active && u.banned.storeNameLower === lower); },
    async listBanned() { return [...users.values()].filter((u) => u.banned && u.banned.active).map(clone).sort((a, b) => b.banned.at - a.banned.at); },
    async listGames() { return [...games.values()].map(clone); },
    async putGame(doc) { games.set(doc.slug, clone(doc)); return clone(doc); },
    async deleteGame(slug) { return games.delete(slug); },
    async getSettings() { return clone(settings); },
    async setSettings(set) { settings = { ...settings, ...set }; return clone(settings); },
    async addEvent(doc) { events.unshift(clone(doc)); return doc; },
    async listEvents(limit = 50) { return events.slice(0, limit).map(clone); },
    _users: users,
  };
}

module.exports = { createMemoryStore };
