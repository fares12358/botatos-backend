'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup, makeUser, login, H } = require('./helpers');

test('login ok returns tokens and profile', async () => {
  const c = setup(); await makeUser(c);
  const r = await login(c).expect(200);
  assert.equal(r.body.profile.storeName, 'MyStore');
  assert.deepEqual(r.body.profile.games, ['lol']);
  assert.ok(r.body.accessToken && r.body.refreshToken);
  assert.equal(r.body.profile.expiresAt, null);
});

test('wrong password and unknown email give same error', async () => {
  const c = setup(); await makeUser(c);
  const a = await login(c, { password: 'nopenopenope' }).expect(401);
  const b = await login(c, { email: 'nobody@test.io' }).expect(401);
  assert.equal(a.body.code, 'INVALID_CREDENTIALS'); assert.equal(b.body.code, 'INVALID_CREDENTIALS');
});

test('second device refused until logout; same device allowed', async () => {
  const c = setup(); await makeUser(c);
  const r1 = await login(c).expect(200);
  const r2 = await login(c, { deviceId: 'device-bbbbbbbb', deviceName: 'PC2' }).expect(409);
  assert.equal(r2.body.code, 'ALREADY_LOGGED_IN');
  await login(c).expect(200); // same device re-login (replaces session)
  const r3 = await login(c).expect(200);
  await c.agent.post('/api/auth/logout').set('Authorization', 'Bearer ' + r3.body.accessToken).expect(200);
  await login(c, { deviceId: 'device-bbbbbbbb' }).expect(200);
  // old token is dead
  const s = await c.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + r1.body.accessToken).expect(401);
  assert.equal(s.body.code, 'SESSION_REPLACED');
});

test('session check works, admin force logout kills it', async () => {
  const c = setup(); const { adm, id } = await makeUser(c);
  const r = await login(c).expect(200);
  const auth = { Authorization: 'Bearer ' + r.body.accessToken };
  await c.agent.post('/api/auth/session').set(auth).send({ storeName: 'mystore' }).expect(200);
  const mm = await c.agent.post('/api/auth/session').set(auth).send({ storeName: 'Other' }).expect(403);
  assert.equal(mm.body.code, 'STORE_MISMATCH');
  await adm.post(`/admin/api/users/${id}/logout`).set(H).expect(200);
  await c.agent.post('/api/auth/session').set(auth).expect(401);
  await login(c, { deviceId: 'device-bbbbbbbb' }).expect(200);
});

test('store mismatch at login is refused and does not take the seat', async () => {
  const c = setup(); await makeUser(c);
  const r = await login(c, { storeName: 'Wrong' }).expect(403);
  assert.equal(r.body.code, 'STORE_MISMATCH');
  await login(c, { storeName: 'MyStore' }).expect(200);
});

test('expired and disabled accounts are refused', async () => {
  const c = setup();
  const { adm, id } = await makeUser(c, { permanent: false, expiresAt: '2099-01-01' });
  await login(c).expect(200);
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ expiresAt: '2020-01-01' }).expect(200);
  assert.equal((await login(c).expect(403)).body.code, 'SUBSCRIPTION_EXPIRED');
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ permanent: true, disabled: true }).expect(200);
  assert.equal((await login(c).expect(403)).body.code, 'ACCOUNT_DISABLED');
});

test('subscription expiring mid-session stops /session', async () => {
  const c = setup(); const { id } = await makeUser(c, { permanent: false, expiresAt: '2099-01-01' });
  const r = await login(c).expect(200);
  await c.store.updateUser(id, { expiresAt: new Date(Date.now() - 1000) });
  const s = await c.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + r.body.accessToken).expect(403);
  assert.equal(s.body.code, 'SUBSCRIPTION_EXPIRED');
});

test('refresh rotates the refresh token', async () => {
  const c = setup(); await makeUser(c);
  const r = await login(c).expect(200);
  const r2 = await c.agent.post('/api/auth/refresh').send({ refreshToken: r.body.refreshToken }).expect(200);
  assert.notEqual(r2.body.refreshToken, r.body.refreshToken);
  await c.agent.post('/api/auth/refresh').send({ refreshToken: r.body.refreshToken }).expect(401);
  await c.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + r2.body.accessToken).expect(200);
});

test('forgot + reset flow, wrong codes, session cleared', async () => {
  const c = setup(); await makeUser(c);
  const r = await login(c).expect(200);
  await c.agent.post('/api/auth/forgot').send({ email: 'ghost@test.io' }).expect(200);
  assert.equal(c.sent.length, 0);
  await c.agent.post('/api/auth/forgot').send({ email: 'u@test.io' }).expect(200);
  assert.equal(c.sent.length, 1);
  const { code } = c.sent[0];
  await c.agent.post('/api/auth/reset').send({ email: 'u@test.io', code: code === '000000' ? '111111' : '000000', newPassword: 'BrandNew123' }).expect(400);
  await c.agent.post('/api/auth/reset').send({ email: 'u@test.io', code, newPassword: 'short' }).expect(400);
  await c.agent.post('/api/auth/reset').send({ email: 'u@test.io', code, newPassword: 'BrandNew123' }).expect(200);
  await c.agent.post('/api/auth/reset').send({ email: 'u@test.io', code, newPassword: 'BrandNew456' }).expect(400); // single use
  await c.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + r.body.accessToken).expect(401);
  await login(c).expect(401);
  await login(c, { password: 'BrandNew123' }).expect(200);
});

test('reset code locks after 5 wrong attempts', async () => {
  const c = setup(); await makeUser(c);
  await c.agent.post('/api/auth/forgot').send({ email: 'u@test.io' }).expect(200);
  const { code } = c.sent[0]; const wrong = code === '123456' ? '654321' : '123456';
  for (let i = 0; i < 5; i++) await c.agent.post('/api/auth/reset').send({ email: 'u@test.io', code: wrong, newPassword: 'BrandNew123' }).expect(400);
  await c.agent.post('/api/auth/reset').send({ email: 'u@test.io', code, newPassword: 'BrandNew123' }).expect(400);
});

test('login is rate limited per email', async () => {
  const c = setup(); await makeUser(c);
  let last;
  for (let i = 0; i < 12; i++) last = await login(c, { password: 'wrongwrongwrong' });
  assert.equal(last.status, 429);
});

test('idle timeout frees the seat when enabled', async () => {
  const c = setup({ SESSION_IDLE_TIMEOUT_MIN: '10' }); const { id } = await makeUser(c);
  await login(c).expect(200);
  await login(c, { deviceId: 'device-bbbbbbbb' }).expect(409);
  const u = await c.store.getUserById(id);
  await c.store.updateSessionIfSid(id, u.activeSession.sid, { lastSeen: new Date(Date.now() - 20 * 60000) });
  await login(c, { deviceId: 'device-bbbbbbbb' }).expect(200);
});

test('tampered / wrong-audience token rejected', async () => {
  const c = setup(); await makeUser(c);
  await c.agent.post('/api/auth/session').set('Authorization', 'Bearer abc.def.ghi').expect(401);
  await c.agent.post('/api/auth/session').expect(401);
});

test('change password while logged in: checks the current one, keeps this device signed in', async () => {
  const c = setup(); await makeUser(c);
  const r = await login(c).expect(200); const auth = { Authorization: 'Bearer ' + r.body.accessToken };
  await c.agent.post('/api/auth/password').send({ currentPassword: 'UserPass123', newPassword: 'BrandNew123' }).expect(401); // no token
  await c.agent.post('/api/auth/password').set(auth).send({ currentPassword: 'wrong-one', newPassword: 'BrandNew123' }).expect(403);
  await c.agent.post('/api/auth/password').set(auth).send({ currentPassword: 'UserPass123', newPassword: 'short' }).expect(400);
  await c.agent.post('/api/auth/password').set(auth).send({ currentPassword: 'UserPass123', newPassword: 'UserPass123' }).expect(400);
  await c.agent.post('/api/auth/password').set(auth).send({ newPassword: 'BrandNew123' }).expect(400);
  await c.agent.post('/api/auth/password').set(auth).send({ currentPassword: 'UserPass123', newPassword: 'BrandNew123' }).expect(200);
  await c.agent.post('/api/auth/session').set(auth).expect(200); // this device is still signed in
  await c.agent.post('/api/auth/password').set(auth).send({ currentPassword: 'UserPass123', newPassword: 'Another1234' }).expect(403); // the old password no longer works
});

test('change password: wrong current passwords are limited per account', async () => {
  const c = setup(); await makeUser(c);
  const r = await login(c).expect(200); const auth = { Authorization: 'Bearer ' + r.body.accessToken };
  let last = 0; for (let i = 0; i < 10; i++) last = (await c.agent.post('/api/auth/password').set(auth).send({ currentPassword: 'nope-' + i, newPassword: 'BrandNew123' })).status;
  assert.equal(last, 429);
});
