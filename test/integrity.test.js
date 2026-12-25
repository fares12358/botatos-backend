'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup, adminAgent, makeUser, login, H } = require('./helpers');
const { sha256, bundleHash } = require('../src/integrity');

const files = { 'manifest.json': sha256('m'), 'src/content.js': sha256('c'), 'src/rules.js': sha256('r') };
const good = { version: '1.0.0', hash: bundleHash(files), files };
const tampered = { ...files, 'src/content.js': sha256('EVIL') };
const bad = { version: '1.0.0', hash: bundleHash(tampered), files: tampered };

async function ready(over = {}) {
  const c = setup({ INTEGRITY_MODE: 'enforce', RELEASE_KEY: 'rk-test-1234567890', ...over });
  const u = await makeUser(c);
  await u.adm.post('/admin/api/releases').set(H).send(good).expect(201);
  return { c, ...u };
}
const lg = (c, integrity, over = {}) => login(c, { integrity, ...over });

test('release registration: idempotent, no overwrite, validated', async () => {
  const c = setup({ INTEGRITY_MODE: 'enforce' }); const adm = await adminAgent(c);
  await adm.post('/admin/api/releases').set(H).send(good).expect(201);
  await adm.post('/admin/api/releases').set(H).send(good).expect(200);
  const other = { ...files, 'src/rules.js': sha256('x') };
  const r = await adm.post('/admin/api/releases').set(H).send({ version: '1.0.0', hash: bundleHash(other), files: other }).expect(409);
  assert.equal(r.body.code, 'VERSION_EXISTS');
  await adm.post('/admin/api/releases').set(H).send({ ...good, version: '1.0.1', hash: 'a'.repeat(64) }).expect(400);
  await adm.post('/admin/api/releases').set(H).send({ version: 'bad version!', hash: good.hash, files }).expect(400);
  const l = await adm.get('/admin/api/releases').expect(200);
  assert.equal(l.body.releases.length, 1);
  await adm.delete('/admin/api/releases/1.0.0').set(H).expect(200);
});

test('release key endpoint works only with the key', async () => {
  const c = setup({ RELEASE_KEY: 'rk-test-1234567890' });
  await c.agent.post('/api/release/register').send(good).expect(401);
  await c.agent.post('/api/release/register').set('X-Release-Key', 'wrong').send(good).expect(401);
  await c.agent.post('/api/release/register').set('X-Release-Key', 'rk-test-1234567890').send(good).expect(201);
  const none = setup();
  await none.agent.post('/api/release/register').set('X-Release-Key', '').send(good).expect(401);
});

test('missing or unknown integrity never bans', async () => {
  const { c, adm, id } = await ready();
  assert.equal((await lg(c, undefined).expect(400)).body.code, 'INTEGRITY_REQUIRED');
  assert.equal((await lg(c, { version: '1.0.0', hash: 'zz' }).expect(400)).body.code, 'INTEGRITY_REQUIRED');
  assert.equal((await lg(c, { version: '9.9.9', hash: good.hash, files }).expect(409)).body.code, 'VERSION_UNKNOWN');
  const b = await adm.get('/admin/api/bans').expect(200);
  assert.equal(b.body.bans.length, 0);
  await lg(c, good).expect(200);
});

test('modified files at login: ban with file list, event, refused afterwards', async () => {
  const { c, adm, id } = await ready();
  const r = await lg(c, bad).expect(403);
  assert.equal(r.body.code, 'ACCOUNT_BANNED'); assert.equal(r.body.reason, 'FILES_CHANGED');
  const b = (await adm.get('/admin/api/bans').expect(200)).body;
  assert.equal(b.bans.length, 1); assert.equal(b.unseen, 1);
  assert.equal(b.bans[0].email, 'u@test.io'); assert.equal(b.bans[0].storeName, 'MyStore');
  assert.deepEqual(b.bans[0].files, [{ path: 'src/content.js', kind: 'changed' }]);
  assert.ok(b.bans[0].at);
  const again = await lg(c, good).expect(403);
  assert.equal(again.body.code, 'ACCOUNT_BANNED');
  const ev = (await adm.get('/admin/api/events').expect(200)).body.events;
  assert.equal(ev[0].type, 'ban');
  const list = (await adm.get('/admin/api/users').expect(200)).body.users;
  assert.equal(list[0].banned, true);
});

test('hash alone (no files) mismatch bans without file names', async () => {
  const { c, adm } = await ready();
  await lg(c, { version: '1.0.0', hash: 'b'.repeat(64) }).expect(403);
  assert.deepEqual((await adm.get('/admin/api/bans')).body.bans[0].files, []);
});

test('files that disagree with the claimed hash are treated as modified', async () => {
  const { c } = await ready();
  await lg(c, { version: '1.0.0', hash: good.hash, files: tampered }).expect(403);
});

test('modification during a session bans and kills it', async () => {
  const { c } = await ready();
  const r = await lg(c, good).expect(200);
  const auth = { Authorization: 'Bearer ' + r.body.accessToken };
  await c.agent.post('/api/auth/session').set(auth).send({ integrity: good }).expect(200);
  const s = await c.agent.post('/api/auth/session').set(auth).send({ integrity: bad }).expect(403);
  assert.equal(s.body.code, 'ACCOUNT_BANNED');
  await c.agent.post('/api/auth/session').set(auth).send({ integrity: good }).expect(401);
});

test('store name ban blocks another account with the same store', async () => {
  const { c, adm } = await ready();
  await adm.post('/admin/api/users').set(H).send({ email: 'two@test.io', password: 'UserPass123', storeName: 'mystore', games: ['lol'], permanent: true }).expect(201);
  await lg(c, bad).expect(403);
  const r = await lg(c, good, { email: 'two@test.io' }).expect(403);
  assert.equal(r.body.reason, 'STORE_BANNED');
});

test('unban: allowed again with official files, banned again if still modified', async () => {
  const { c, adm, id } = await ready();
  await lg(c, bad).expect(403);
  await adm.post(`/admin/api/users/${id}/unban`).set(H).expect(200);
  assert.equal((await adm.get('/admin/api/bans')).body.bans.length, 0);
  await lg(c, bad).expect(403); // still modified: banned again
  assert.equal((await adm.get('/admin/api/bans')).body.bans.length, 1);
  await adm.post(`/admin/api/users/${id}/unban`).set(H).expect(200);
  await lg(c, good).expect(200);
  await adm.post(`/admin/api/users/${id}/unban`).set(H).expect(404);
});

test('seen and keep-ban', async () => {
  const { c, adm, id } = await ready();
  await lg(c, bad).expect(403);
  await adm.post('/admin/api/bans/seen').set(H).expect(200);
  let b = (await adm.get('/admin/api/bans')).body; assert.equal(b.unseen, 0);
  await adm.post(`/admin/api/users/${id}/keep-ban`).set(H).expect(200);
  b = (await adm.get('/admin/api/bans')).body; assert.equal(b.bans[0].reviewed, true);
  await lg(c, good).expect(403);
});

test('integrity off mode ignores the field', async () => {
  const c = setup({ INTEGRITY_MODE: 'off' }); await makeUser(c);
  await login(c).expect(200);
});

test('reference hash script output is accepted by the server', async () => {
  const fs = require('fs'); const os = require('os'); const path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-'));
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({ version: '2.0.0' }));
  fs.mkdirSync(path.join(dir, 'src')); fs.writeFileSync(path.join(dir, 'src', 'a.js'), 'x=1');
  fs.mkdirSync(path.join(dir, 'docs')); fs.writeFileSync(path.join(dir, 'docs', 'skip.png'), 'x');
  const rel = require('../scripts/hash-extension').build(dir);
  assert.deepEqual(Object.keys(rel.files), ['manifest.json', 'src/a.js']);
  const c = setup(); const adm = await adminAgent(c);
  await adm.post('/admin/api/releases').set(H).send(rel).expect(201);
});
