'use strict';
const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { setup, makeUser, login, adminAgent, H } = require('./helpers');

const body = (l, over = {}) => ({ deviceId: 'device-aaaaaaaa', deviceName: 'PC1', resumeKey: l.body.resumeKey, ...over });

test('login hands out a resume key; resume signs in again on the same device without a password', async () => {
  const ctx = setup(); const { id, adm } = await makeUser(ctx);
  const l = await login(ctx).expect(200);
  assert.ok(l.body.resumeKey && l.body.resumeKey.startsWith(id + '.'));
  // the session gets dropped by accident (e.g. token mismatch): simulate by clearing the seat only
  await ctx.store.clearSession(id);
  await ctx.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + l.body.accessToken).send({}).expect(401);
  const r = await ctx.agent.post('/api/auth/resume').send(body(l)).expect(200);
  assert.ok(r.body.accessToken && r.body.refreshToken && r.body.resumeKey && r.body.resumeKey !== l.body.resumeKey);
  await ctx.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + r.body.accessToken).send({}).expect(200);
  await ctx.agent.post('/api/auth/resume').send(body(l)).expect(401); // the old key was replaced
  void adm;
});

test('resume refuses: other device, other user key, explicit logout, force logout, password change, disabled', async () => {
  const ctx = setup(); const { id, adm } = await makeUser(ctx);
  let l = await login(ctx).expect(200);
  await ctx.store.clearSession(id);
  await ctx.agent.post('/api/auth/resume').send(body(l, { deviceId: 'device-bbbbbbbb' })).expect(401);
  await ctx.agent.post('/api/auth/resume').send(body(l, { resumeKey: 'nope' })).expect(401);
  await ctx.agent.post('/api/auth/resume').send({}).expect(401);
  // another device logged in meanwhile: the old key is dead and the seat is not touched
  const other = await login(ctx, { deviceId: 'device-bbbbbbbb' }).expect(200);
  await ctx.agent.post('/api/auth/resume').send(body(l)).expect(401); // the other device's login replaced the key
  await ctx.agent.post('/api/auth/logout').set('Authorization', 'Bearer ' + other.body.accessToken).expect(200);

  // explicit logout kills the key
  l = await login(ctx).expect(200);
  await ctx.agent.post('/api/auth/logout').set('Authorization', 'Bearer ' + l.body.accessToken).expect(200);
  await ctx.agent.post('/api/auth/resume').send(body(l)).expect(401);
  // admin force logout
  l = await login(ctx).expect(200);
  await adm.post('/admin/api/users/' + id + '/logout').set(H).expect(200);
  await ctx.agent.post('/api/auth/resume').send(body(l)).expect(401);
  // password change by admin
  l = await login(ctx).expect(200);
  await adm.patch('/admin/api/users/' + id).set(H).send({ password: 'NewPass12345' }).expect(200);
  await ctx.agent.post('/api/auth/resume').send(body(l)).expect(401);
  // disabled
  l = await login(ctx, { password: 'NewPass12345' }).expect(200);
  await ctx.store.clearSession(id);
  await adm.patch('/admin/api/users/' + id).set(H).send({ disabled: true }).expect(200);
  const d = await ctx.agent.post('/api/auth/resume').send(body(l)); assert.ok(d.status === 401 || d.status === 403);
});

test('admin session slides: renewed on use after more than 6h, capped at 7 days', async () => {
  const ctx = setup();
  const a = await adminAgent(ctx);
  const mk = (ageH) => {
    const t0 = Date.now() - ageH * 3600e3;
    return jwt.sign({ t0 }, ctx.config.jwtSecret, { algorithm: 'HS256', subject: ctx.config.adminEmail, audience: 'admin', issuer: 'botatos', expiresIn: 3600 }); // 1h left
  };
  let r = await request(ctx.app).get('/admin/api/me').set('Cookie', 'adm=' + mk(7)).expect(200);
  assert.ok((r.headers['set-cookie'] || []).some((c) => c.startsWith('adm=')));
  r = await request(ctx.app).get('/admin/api/me').set('Cookie', 'adm=' + mk(24 * 8)).expect(200); // still valid token, but past the cap: not renewed
  assert.ok(!(r.headers['set-cookie'] || []).some((c) => c.startsWith('adm=')));
  const fresh = await a.get('/admin/api/me').expect(200);
  assert.ok(!(fresh.headers['set-cookie'] || []).some((c) => c.startsWith('adm=')));
});

test('admin form save keeps the silent sign-in unless something that must log out changed', async () => {
  const { setup, makeUser, H } = require('./helpers');
  const c = setup(); const { adm, id } = await makeUser(c);
  const dev = { deviceId: 'device-abcdef-1', deviceName: 'T', storeName: 'MyStore' };
  const lg = await c.agent.post('/api/auth/login').send({ email: 'u@test.io', password: 'UserPass123', ...dev }).expect(200);
  // the dashboard sends the whole form: same email and store, new permission
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ email: 'u@test.io', storeName: 'MyStore', games: ['lol'], autoPricing: { items: true } }).expect(200);
  await c.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + lg.body.accessToken).send({ storeName: 'MyStore' }).expect(200);
  // a real store change drops the seat but resume still works for the new store only
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ storeName: 'Other' }).expect(200);
  await c.agent.post('/api/auth/resume').send({ ...dev, resumeKey: lg.body.resumeKey, storeName: 'MyStore' }).expect(403);
  await c.agent.post('/api/auth/resume').send({ ...dev, resumeKey: lg.body.resumeKey, storeName: 'Other' }).expect(200);
  // disabling, a new password: no silent sign-in
  const lg2 = await c.agent.post('/api/auth/login').send({ email: 'u@test.io', password: 'UserPass123', ...dev, storeName: 'Other' }).expect(200);
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ password: 'NewPass12345' }).expect(200);
  await c.agent.post('/api/auth/resume').send({ ...dev, resumeKey: lg2.body.resumeKey, storeName: 'Other' }).expect(401);
});
