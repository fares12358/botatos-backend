'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { setup, makeUser, login, H } = require('./helpers');
const { createApp } = require('../src/app');
const request = require('supertest');
const { createTelegram, formatOffer } = require('../src/telegram');

function withTg(over = {}) {
  const ctx = setup({ TELEGRAM_BOT_TOKEN: '123:SECRETTOKEN', TELEGRAM_WEBHOOK_SECRET: 'whsec', ...over });
  const calls = [];
  const fake = async (url, o) => { calls.push({ url, body: JSON.parse(o.body) }); return { ok: ctx.fail ? false : true, status: ctx.fail ? 403 : 200, json: async () => (ctx.fail ? { ok: false, description: 'blocked 123:SECRETTOKEN' } : { ok: true }) }; };
  const telegram = createTelegram(ctx.config, (...a) => fake(...a));
  ctx.app = createApp({ store: ctx.store, mailer: { async sendResetCode() {} }, config: ctx.config, telegram });
  ctx.agent = request(ctx.app); ctx.calls = calls;
  return ctx;
}
const offer = { game: 'League of Legends', request: 'Rank boost', price: '25 USD', delivery: '8 hours', buyer: 'MVDTeam', details: { From: 'Silver III', To: '<b>Gold</b>' }, message: 'Hi', link: 'https://www.eldorado.gg/x' };

test('offer goes to this account chat through the one bot, html escaped', async () => {
  const ctx = withTg();
  const { adm, id } = await makeUser(ctx, { telegramChatId: '555111' });
  const l = await login(ctx);
  assert.equal(l.body.profile.telegram, true);
  const r = await ctx.agent.post('/api/auth/notify/offer').set('Authorization', 'Bearer ' + l.body.accessToken).send(offer);
  assert.equal(r.status, 200); assert.equal(r.body.sent, true);
  assert.equal(ctx.calls.length, 1);
  assert.match(ctx.calls[0].url, /bot123:SECRETTOKEN\/sendMessage/);
  assert.equal(ctx.calls[0].body.chat_id, '555111');
  assert.match(ctx.calls[0].body.text, /MVDTeam/); assert.match(ctx.calls[0].body.text, /&lt;b&gt;Gold/);
  void adm; void id;
});

test('two accounts use different chats', async () => {
  const ctx = withTg();
  const { adm } = await makeUser(ctx, { telegramChatId: '111111' });
  await adm.post('/admin/api/users').set(H).send({ email: 'v@test.io', password: 'UserPass123', storeName: 'Other', games: ['lol'], permanent: true, telegramChatId: '-222222' }).expect(201);
  const a = await login(ctx);
  const b = await ctx.agent.post('/api/auth/login').send({ email: 'v@test.io', password: 'UserPass123', deviceId: 'device-bbbbbbbb' });
  await ctx.agent.post('/api/auth/notify/offer').set('Authorization', 'Bearer ' + a.body.accessToken).send(offer).expect(200);
  await ctx.agent.post('/api/auth/notify/offer').set('Authorization', 'Bearer ' + b.body.accessToken).send(offer).expect(200);
  assert.deepEqual(ctx.calls.map((c) => c.body.chat_id), ['111111', '-222222']);
});

test('no chat id, no token, bad token, telegram failure', async () => {
  let ctx = withTg();
  await makeUser(ctx);
  let l = await login(ctx);
  let r = await ctx.agent.post('/api/auth/notify/offer').set('Authorization', 'Bearer ' + l.body.accessToken).send(offer);
  assert.equal(r.body.sent, false); assert.equal(r.body.reason, 'NO_CHAT_ID'); assert.equal(l.body.profile.telegram, false);
  ctx = setup(); await makeUser(ctx, { telegramChatId: '555111' }); l = await login(ctx);
  r = await ctx.agent.post('/api/auth/notify/offer').set('Authorization', 'Bearer ' + l.body.accessToken).send(offer);
  assert.equal(r.body.reason, 'TELEGRAM_OFF');
  await ctx.agent.post('/api/auth/notify/offer').send(offer).expect(401);
  ctx = withTg(); ctx.fail = true; await makeUser(ctx, { telegramChatId: '555111' }); l = await login(ctx);
  r = await ctx.agent.post('/api/auth/notify/offer').set('Authorization', 'Bearer ' + l.body.accessToken).send(offer);
  assert.equal(r.status, 502); assert.ok(!JSON.stringify(r.body).includes('SECRETTOKEN'));
  // the session is still fine
  await ctx.agent.post('/api/auth/session').set('Authorization', 'Bearer ' + l.body.accessToken).send({}).expect(200);
});

test('chat id validation and admin edit / test', async () => {
  const ctx = withTg();
  const { adm, id } = await makeUser(ctx);
  await adm.patch('/admin/api/users/' + id).set(H).send({ telegramChatId: 'abc' }).expect(400);
  const p = await adm.patch('/admin/api/users/' + id).set(H).send({ telegramChatId: ' 98765432 ' }).expect(200);
  assert.equal(p.body.user.telegramChatId, '98765432');
  await adm.post('/admin/api/users/' + id + '/telegram-test').set(H).expect(200);
  assert.equal(ctx.calls.at(-1).body.chat_id, '98765432');
  const c = await adm.patch('/admin/api/users/' + id).set(H).send({ telegramChatId: '' }).expect(200);
  assert.equal(c.body.user.telegramChatId, '');
  await adm.post('/admin/api/users/' + id + '/telegram-test').set(H).expect(400);
});

test('webhook: wrong secret is 404, private chat gets its id', async () => {
  const ctx = withTg();
  await ctx.agent.post('/api/telegram/webhook/nope').send({ message: { chat: { id: 7, type: 'private' } } }).expect(404);
  await ctx.agent.post('/api/telegram/webhook/whsec').send({ message: { chat: { id: 424242, type: 'private' }, text: '/start' } }).expect(200);
  assert.equal(ctx.calls.length, 1); assert.equal(ctx.calls[0].body.chat_id, '424242'); assert.match(ctx.calls[0].body.text, /424242/);
  await ctx.agent.post('/api/telegram/webhook/whsec').send({ message: { chat: { id: -9, type: 'group' } } }).expect(200);
  assert.equal(ctx.calls.length, 1);
});

test('formatOffer caps length', () => {
  assert.ok(formatOffer({ message: 'x'.repeat(9000), details: Array.from({ length: 80 }, (_, i) => ['k' + i, 'v'.repeat(900)]) }).length <= 4000);
});

test('session end reason is recorded', async () => {
  const ctx = withTg();
  const { adm, id } = await makeUser(ctx);
  const l = await login(ctx);
  await ctx.agent.post('/api/auth/logout').set('Authorization', 'Bearer ' + l.body.accessToken).expect(200);
  await login(ctx);
  await adm.post('/admin/api/users/' + id + '/logout').set(H).expect(200);
  const ev = (await adm.get('/admin/api/events').expect(200)).body.events.filter((e) => e.type === 'session_end').map((e) => e.reason);
  assert.deepEqual(ev.sort(), ['ADMIN_FORCE_LOGOUT', 'LOGOUT_BY_EXTENSION']);
});

test('user sets, tests and clears own chat id', async () => {
  const ctx = withTg();
  await makeUser(ctx);
  const l = await login(ctx); const A = 'Bearer ' + l.body.accessToken;
  assert.equal(l.body.profile.telegramChatId, null);
  await ctx.agent.post('/api/auth/telegram').set('Authorization', A).send({ chatId: 'x1' }).expect(400);
  let r = await ctx.agent.post('/api/auth/telegram').set('Authorization', A).send({ chatId: ' 777888 ' }).expect(200);
  assert.equal(r.body.profile.telegramChatId, '777888'); assert.equal(r.body.profile.telegram, true);
  r = await ctx.agent.post('/api/auth/telegram/test').set('Authorization', A).expect(200);
  assert.equal(r.body.sent, true); assert.equal(ctx.calls.at(-1).body.chat_id, '777888');
  r = await ctx.agent.post('/api/auth/telegram').set('Authorization', A).send({ chatId: '' }).expect(200);
  assert.equal(r.body.profile.telegramChatId, null);
  r = await ctx.agent.post('/api/auth/telegram/test').set('Authorization', A).expect(200);
  assert.equal(r.body.reason, 'NO_CHAT_ID');
  await ctx.agent.post('/api/auth/telegram').send({ chatId: '1' }).expect(401);
});
