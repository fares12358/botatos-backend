'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup, makeUser, login, H } = require('./helpers');
const { sha256, bundleHash } = require('../src/integrity');

const rel = (version, tamper) => {
  const files = { 'a.js': sha256(version + (tamper ? 'EVIL' : '')) };
  return { version, hash: bundleHash(files), files };
};
const official = (v) => { const r = rel(v); return { version: r.version, hash: r.hash, files: r.files }; };

async function ready() {
  const c = setup({ INTEGRITY_MODE: 'enforce' });
  const u = await makeUser(c);
  for (const v of ['1.0.0', '1.2.0', '1.10.0']) await u.adm.post('/admin/api/releases').set(H).send(rel(v)).expect(201);
  return { c, ...u };
}
const lg = (c, v, tamper) => login(c, { integrity: tamper ? rel(v, true) : official(v) });
const policy = (adm, body) => adm.put('/admin/api/settings').set(H).send(body);

test('default: switch off, every registered version works', async () => {
  const { c, adm } = await ready();
  const s = await adm.get('/admin/api/settings').expect(200);
  assert.equal(s.body.policy.forceUpdate, false); assert.equal(s.body.policy.allowedOlder, 5);
  await lg(c, '1.0.0').expect(200);
});

test('forced update: newest + N older by semver order, never bans', async () => {
  const { c, adm } = await ready();
  await policy(adm, { forceUpdate: true, allowedOlder: 1 }).expect(200);
  await lg(c, '1.10.0').expect(200);
  const r = await lg(c, '1.0.0', false).expect(403);
  assert.equal(r.body.code, 'UPDATE_REQUIRED'); assert.equal(r.body.latest, '1.10.0'); assert.equal(r.body.minVersion, '1.2.0');
  assert.equal((await adm.get('/admin/api/bans')).body.bans.length, 0);
  await policy(adm, { allowedOlder: 0 }).expect(200);
  assert.equal((await lg(c, '1.2.0').expect(403)).body.code, 'UPDATE_REQUIRED');
  await lg(c, '1.10.0').expect(200);
  await policy(adm, { allowedOlder: 5 }).expect(200);
  await lg(c, '1.0.0').expect(200);
  await policy(adm, { forceUpdate: false, allowedOlder: 0 }).expect(200);
  await lg(c, '1.0.0').expect(200);
});

test('session of a version that became too old is ended', async () => {
  const { c, adm } = await ready();
  await policy(adm, { forceUpdate: true, allowedOlder: 1 }).expect(200);
  const r = await lg(c, '1.2.0').expect(200);
  const auth = { Authorization: 'Bearer ' + r.body.accessToken };
  await c.agent.post('/api/auth/session').set(auth).send({ integrity: official('1.2.0') }).expect(200);
  await policy(adm, { allowedOlder: 0 }).expect(200);
  const s = await c.agent.post('/api/auth/session').set(auth).send({ integrity: official('1.2.0') }).expect(403);
  assert.equal(s.body.code, 'UPDATE_REQUIRED');
  await c.agent.post('/api/auth/session').set(auth).send({ integrity: official('1.10.0') }).expect(401);
});

test('modified files on an old version still ban; unknown versions still refused', async () => {
  const { c, adm } = await ready();
  await policy(adm, { forceUpdate: true, allowedOlder: 0 }).expect(200);
  assert.equal((await lg(c, '1.0.0', true).expect(403)).body.code, 'ACCOUNT_BANNED');
  const u2 = await login(c, { email: 'nobody@test.io', integrity: official('1.0.0') });
  assert.equal(u2.status, 401);
});

test('releases list shows state; settings are validated and admin-only', async () => {
  const { c, adm } = await ready();
  await policy(adm, { forceUpdate: true, allowedOlder: 1 }).expect(200);
  const l = (await adm.get('/admin/api/releases').expect(200)).body;
  assert.deepEqual(l.releases.map((r) => [r.version, r.state]), [['1.10.0', 'latest'], ['1.2.0', 'allowed'], ['1.0.0', 'blocked']]);
  assert.equal(l.policy.minVersion, '1.2.0');
  await policy(adm, { allowedOlder: -1 }).expect(400);
  await policy(adm, { allowedOlder: 2.5 }).expect(400);
  await policy(adm, { allowedOlder: 99 }).expect(400);
  await policy(adm, { forceUpdate: 'yes' }).expect(400);
  await c.agent.put('/admin/api/settings').set(H).send({ forceUpdate: true }).expect(401);
});

test('release info on login, session and refresh', async () => {
  const { c, adm } = await ready();
  let l = await lg(c, '1.0.0').expect(200);
  assert.deepEqual(l.body.release, { latest: '1.10.0', behind: 2, forced: false, allowedOlder: null, minVersion: null });
  await policy(adm, { forceUpdate: true, allowedOlder: 2 }).expect(200);
  const s = await c.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + l.body.accessToken).send({ integrity: official('1.0.0') }).expect(200);
  assert.deepEqual(s.body.release, { latest: '1.10.0', behind: 2, forced: true, allowedOlder: 2, minVersion: '1.0.0' });
  const r = await c.agent.post('/api/auth/refresh').send({ refreshToken: l.body.refreshToken }).expect(200);
  assert.equal(r.body.release.behind, 2); // version remembered from login/session
  await policy(adm, { forceUpdate: true, allowedOlder: 0 }).expect(200);
  const g = await c.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + r.body.accessToken).send({ integrity: official('1.0.0') });
  assert.equal(g.status, 403); assert.equal(g.body.code, 'UPDATE_REQUIRED');
});
