'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup, adminAgent, makeUser, login, H } = require('./helpers');

test('admin API requires login and header', async () => {
  const c = setup();
  await c.agent.get('/admin/api/users').expect(401);
  await c.agent.post('/admin/api/login').send({ email: 'admin@test.io', password: 'AdminPass123' }).expect(403); // missing header
  await c.agent.post('/admin/api/login').set(H).send({ email: 'admin@test.io', password: 'wrong' }).expect(401);
  const a = await adminAgent(c);
  await a.get('/admin/api/users').expect(200);
  await a.post('/admin/api/users').send({}).expect(403); // CSRF header missing
});

test('user JWT cannot open admin API', async () => {
  const c = setup(); await makeUser(c);
  const r = await login(c).expect(200);
  await c.agent.get('/admin/api/users').set('Authorization', 'Bearer ' + r.body.accessToken).expect(401);
});

test('create validates games, dates, duplicates', async () => {
  const c = setup(); const adm = await adminAgent(c);
  const base = { email: 'a@test.io', password: 'Password123', storeName: 'S1', games: ['lol'] };
  await adm.post('/admin/api/users').set(H).send({ ...base, permanent: true, games: ['nope'] }).expect(400);
  await adm.post('/admin/api/users').set(H).send({ ...base }).expect(400); // no expiry info
  await adm.post('/admin/api/users').set(H).send({ ...base, expiresAt: '31/12/2030' }).expect(400);
  await adm.post('/admin/api/users').set(H).send({ ...base, password: 'short', permanent: true }).expect(400);
  const ok = await adm.post('/admin/api/users').set(H).send({ ...base, expiresAt: '2030-12-31' }).expect(201);
  assert.equal(ok.body.user.expiresAt, '2030-12-31');
  assert.equal(ok.body.user.passwordHash, undefined);
  await adm.post('/admin/api/users').set(H).send({ ...base, permanent: true }).expect(409);
});

test('edit games/store/password kicks the device', async () => {
  const c = setup(); const { adm, id } = await makeUser(c);
  const r = await login(c).expect(200);
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ games: ['lol', 'valorant'] }).expect(200);
  await c.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + r.body.accessToken).expect(200); // games change keeps session
  const s = await c.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + r.body.accessToken);
  assert.deepEqual(s.body.profile.games, ['lol', 'valorant']);
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ storeName: 'NewStore' }).expect(200);
  await c.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + r.body.accessToken).expect(401);
  await login(c, { storeName: 'NewStore' }).expect(200);
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ password: 'ChangedPass1' }).expect(200);
  await login(c).expect(401);
  await login(c, { password: 'ChangedPass1' }).expect(200);
});

test('delete removes account; list never leaks hashes', async () => {
  const c = setup(); const { adm, id } = await makeUser(c);
  const l = await adm.get('/admin/api/users').expect(200);
  assert.ok(!JSON.stringify(l.body).includes('passwordHash'));
  assert.ok(!JSON.stringify(l.body).includes('refreshHash'));
  await adm.delete(`/admin/api/users/${id}`).set(H).expect(200);
  await adm.delete(`/admin/api/users/${id}`).set(H).expect(404);
  await login(c).expect(401);
});

test('dashboard files are served', async () => {
  const c = setup();
  await c.agent.get('/admin').expect(200).expect('Content-Type', /html/);
  await c.agent.get('/admin/app.js').expect(200);
  await c.agent.get('/admin/style.css').expect(200);
  await c.agent.get('/admin/assets/mark.svg').expect(200).expect('Content-Type', /svg/);
  await c.agent.get('/admin/assets/favicon.ico').expect(200);
  await c.agent.get('/admin/assets/..%2Fapp.js').expect(404);
  await c.agent.get('/admin/assets/nothing.png').expect(404);
});

test('meta returns games and the dashboard version', async () => {
  const c = setup(); const a = await adminAgent(c);
  const r = await a.get('/admin/api/meta').expect(200);
  assert.ok(r.body.games.some((g) => g.slug === 'lol'));
  assert.match(r.body.version, /^\d+\.\d+\.\d+$/);
});

test('auto pricing: off by default, admin sets it per listing type, the profile carries it', async () => {
  const c = setup(); const { adm, id } = await makeUser(c);
  const r = await login(c).expect(200);
  const off = { items: false, accounts: false, currency: false, topups: false, giftcards: false };
  assert.deepEqual(r.body.profile.autoPricing, off);
  const p = await adm.patch(`/admin/api/users/${id}`).set(H).send({ autoPricing: { items: true } }).expect(200);
  assert.deepEqual(p.body.user.autoPricing, { ...off, items: true });
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ autoPricing: { topups: true } }).expect(200); // other types keep their value
  const s = await c.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + r.body.accessToken).expect(200); // no forced logout
  assert.deepEqual(s.body.profile.autoPricing, { ...off, items: true, topups: true });
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ autoPricing: { boosting: true } }).expect(400);
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ autoPricing: { items: 'yes' } }).expect(400);
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ autoPricing: [] }).expect(400);
});
