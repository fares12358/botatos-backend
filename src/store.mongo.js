'use strict';
const { MongoClient, ObjectId } = require('mongodb');

// Cached across serverless invocations (module scope survives warm starts).
let cached = global.__botatosMongo;
if (!cached) cached = global.__botatosMongo = { promise: null };

async function connect(cfg) {
  if (!cached.promise) {
    const client = new MongoClient(cfg.mongoUri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 8000,
    });
    cached.promise = client.connect().then(async (c) => {
      const db = c.db(cfg.mongoDb);
      await db.collection('users').createIndex({ email: 1 }, { unique: true });
      await db.collection('users').createIndex({ 'activeSession.sid': 1 }, { sparse: true });
      await db.collection('users').createIndex({ 'banned.storeNameLower': 1 }, { sparse: true });
      await db.collection('releases').createIndex({ version: 1 }, { unique: true });
      await db.collection('events').createIndex({ at: -1 });
      await db.collection('rate').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
      return db;
    }).catch((e) => { cached.promise = null; throw e; });
  }
  return cached.promise;
}

const oid = (id) => (ObjectId.isValid(id) ? new ObjectId(id) : null);
const out = (d) => (d ? { ...d, id: String(d._id), _id: undefined } : null);

function createMongoStore(cfg) {
  const users = async () => (await connect(cfg)).collection('users');
  const rate = async () => (await connect(cfg)).collection('rate');
  const releases = async () => (await connect(cfg)).collection('releases');
  const gamesC = async () => (await connect(cfg)).collection('games');
  const settingsC = async () => (await connect(cfg)).collection('settings');
  const events = async () => (await connect(cfg)).collection('events');

  return {
    async init() { await connect(cfg); },
    async getUserById(id) { const _id = oid(id); return _id ? out(await (await users()).findOne({ _id })) : null; },
    async getUserByEmail(email) { return out(await (await users()).findOne({ email })); },
    async getUserBySid(sid) { return out(await (await users()).findOne({ 'activeSession.sid': sid })); },
    async listUsers() {
      return (await (await users()).find({}).sort({ createdAt: -1 }).toArray()).map(out);
    },
    async createUser(doc) {
      try {
        const r = await (await users()).insertOne(doc);
        return out({ ...doc, _id: r.insertedId });
      } catch (e) {
        if (e && e.code === 11000) { const err = new Error('duplicate'); err.code = 'DUP'; throw err; }
        throw e;
      }
    },
    async updateUser(id, set = {}, unset = {}) {
      const _id = oid(id); if (!_id) return null;
      const upd = {};
      if (Object.keys(set).length) upd.$set = set;
      if (Object.keys(unset).length) upd.$unset = unset;
      if (!Object.keys(upd).length) return this.getUserById(id);
      const r = await (await users()).findOneAndUpdate({ _id }, upd, { returnDocument: 'after' });
      return out(r);
    },
    async deleteUser(id) { const _id = oid(id); if (!_id) return false; return (await (await users()).deleteOne({ _id })).deletedCount === 1; },

    // Atomic: take the single device seat. Succeeds when the seat is free, held by the same device, or idle-expired.
    async claimSession(id, session, idleCutoff) {
      const _id = oid(id); if (!_id) return false;
      const or = [
        { activeSession: { $exists: false } },
        { activeSession: null },
        { 'activeSession.deviceId': session.deviceId },
      ];
      if (idleCutoff) or.push({ 'activeSession.lastSeen': { $lt: idleCutoff } });
      const r = await (await users()).updateOne({ _id, $or: or }, { $set: { activeSession: session } });
      return r.modifiedCount === 1;
    },
    async clearSession(id, sid) {
      const _id = oid(id); if (!_id) return false;
      const filter = sid ? { _id, 'activeSession.sid': sid } : { _id };
      const r = await (await users()).updateOne(filter, { $unset: { activeSession: '' } });
      return r.modifiedCount === 1;
    },
    // Replace session fields only if sid still matches (refresh rotation / heartbeat).
    async updateSessionIfSid(id, sid, fields) {
      const _id = oid(id); if (!_id) return false;
      const set = {};
      for (const k of Object.keys(fields)) set['activeSession.' + k] = fields[k];
      const r = await (await users()).updateOne({ _id, 'activeSession.sid': sid }, { $set: set });
      return r.matchedCount === 1;
    },
    async getRelease(version) { return out(await (await releases()).findOne({ version })); },
    async putRelease(doc) {
      try { await (await releases()).insertOne({ ...doc }); return doc; }
      catch (e) { if (e && e.code === 11000) { const err = new Error('duplicate'); err.code = 'DUP'; throw err; } throw e; }
    },
    async deleteRelease(version) { return (await (await releases()).deleteOne({ version })).deletedCount === 1; },
    async listReleases() { return (await (await releases()).find({}).sort({ createdAt: -1 }).toArray()).map(out); },
    async findActiveBanByStore(lower) { return out(await (await users()).findOne({ 'banned.active': true, 'banned.storeNameLower': lower })); },
    async listBanned() { return (await (await users()).find({ 'banned.active': true }).sort({ 'banned.at': -1 }).toArray()).map(out); },
    async listGames() { return (await (await gamesC()).find({}).toArray()).map(out); },
    async putGame(doc) { await (await gamesC()).updateOne({ _id: doc.slug }, { $set: doc }, { upsert: true }); return doc; },
    async deleteGame(slug) { return (await (await gamesC()).deleteOne({ _id: slug })).deletedCount === 1; },
    async getSettings() { return (await (await settingsC()).findOne({ _id: 'main' })) || {}; },
    async setSettings(set) { await (await settingsC()).updateOne({ _id: 'main' }, { $set: set }, { upsert: true }); return this.getSettings(); },
    async addEvent(doc) { await (await events()).insertOne({ ...doc }); return doc; },
    async listEvents(limit = 50) { return (await (await events()).find({}).sort({ at: -1 }).limit(limit).toArray()).map(out); },
    // Fixed-window counter shared by every serverless instance.
    async rateHit(key, windowMs) {
      const now = Date.now();
      const bucket = Math.floor(now / windowMs);
      const k = key + ':' + bucket;
      const r = await (await rate()).findOneAndUpdate(
        { _id: k },
        { $inc: { n: 1 }, $setOnInsert: { expiresAt: new Date((bucket + 1) * windowMs + 60000) } },
        { upsert: true, returnDocument: 'after' }
      );
      return r.n;
    },
  };
}

module.exports = { createMongoStore };
