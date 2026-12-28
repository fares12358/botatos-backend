'use strict';
const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { setup, makeUser, login } = require('./helpers');
const { createApp } = require('../src/app');
const { createTelegram } = require('../src/telegram');
const { createDiscord, parseWebhook, maskWebhook } = require('../src/discord');

const HOOK = 'https://discord.com/api/webhooks/123456789012345678/' + 'A'.repeat(20) + 'b'.repeat(20) + 'WXYZ';
function mk(over = {}, tgOn = false) {
  const ctx = setup(tgOn ? { TELEGRAM_BOT_TOKEN: '1:TT' } : {});
  ctx.dc = []; ctx.tg = []; ctx.dcFail = false; ctx.tgFail = false;
  const dfetch = async (url, o) => { ctx.dc.push({ url, body: JSON.parse(o.body) }); return { ok: !ctx.dcFail, status: ctx.dcFail ? 404 : 204 }; };
  const tfetch = async (url, o) => { ctx.tg.push(JSON.parse(o.body)); return { ok: !ctx.tgFail, status: ctx.tgFail ? 403 : 200, json: async () => ({ ok: !ctx.tgFail }) }; };
  ctx.app = createApp({ store: ctx.store, mailer: { async sendResetCode() {} }, config: ctx.config, telegram: createTelegram(ctx.config, tfetch), discord: createDiscord(dfetch), ...over });
  ctx.agent = request(ctx.app);
  return ctx;
}
const offer = { game: 'LoL', request: 'Rank boost', price: '25 USD', buyer: 'MVDTeam', details: { From: 'Silver' }, message: '@everyone hi', link: 'https://www.eldorado.gg/x' };

test('webhook url validation and masking', () => {
  assert.ok(parseWebhook(HOOK)); assert.equal(parseWebhook('http://discord.com/api/webhooks/1/x'), null);
  assert.equal(parseWebhook('https://evil.com/api/webhooks/123456789012345678/' + 'a'.repeat(40)), null);
  assert.equal(parseWebhook('https://discord.com.evil.com/api/webhooks/123456789012345678/' + 'a'.repeat(40)), null);
  const m = maskWebhook(HOOK); assert.ok(m.endsWith('WXYZ') && !m.includes('AAAA'));
});

test('user sets, tests, clears the webhook; secret never returned', async () => {
  const ctx = mk(); await makeUser(ctx);
  const l = await login(ctx); const A = 'Bearer ' + l.body.accessToken;
  assert.equal(l.body.profile.discord, false);
  await ctx.agent.post('/api/auth/discord').set('Authorization', A).send({ webhookUrl: 'https://example.com/x' }).expect(400);
  let r = await ctx.agent.post('/api/auth/discord').set('Authorization', A).send({ webhookUrl: ' ' + HOOK + ' ' }).expect(200);
  assert.equal(r.body.profile.discord, true);
  assert.ok(!JSON.stringify(r.body).includes('AAAAAAAA')); assert.ok(r.body.profile.discordWebhook.endsWith('WXYZ'));
  r = await ctx.agent.post('/api/auth/discord/test').set('Authorization', A).expect(200);
  assert.equal(r.body.sent, true); assert.equal(ctx.dc[0].url, HOOK); assert.match(ctx.dc[0].body.content, /MyStore/);
  assert.deepEqual(ctx.dc[0].body.allowed_mentions, { parse: [] });
  r = await ctx.agent.post('/api/auth/discord').set('Authorization', A).send({ webhookUrl: '' }).expect(200);
  assert.equal(r.body.profile.discord, false); assert.equal(r.body.profile.discordWebhook, null);
  r = await ctx.agent.post('/api/auth/discord/test').set('Authorization', A).expect(200);
  assert.equal(r.body.reason, 'NO_WEBHOOK');
  await ctx.agent.post('/api/auth/discord').send({ webhookUrl: HOOK }).expect(401);
});

test('offer goes to discord, telegram, or both; failures are reported per channel', async () => {
  const ctx = mk({}, true); await makeUser(ctx, { telegramChatId: '555111' });
  const l = await login(ctx); const A = 'Bearer ' + l.body.accessToken;
  let r = await ctx.agent.post('/api/auth/notify/offer').set('Authorization', A).send(offer).expect(200);
  assert.deepEqual(r.body.channels, { telegram: true, discord: null }); assert.equal(ctx.dc.length, 0);
  await ctx.agent.post('/api/auth/discord').set('Authorization', A).send({ webhookUrl: HOOK }).expect(200);
  r = await ctx.agent.post('/api/auth/notify/offer').set('Authorization', A).send(offer).expect(200);
  assert.deepEqual(r.body.channels, { telegram: true, discord: true });
  const e = ctx.dc.at(-1).body.embeds[0]; assert.equal(e.title, 'New offer sent'); assert.ok(e.fields.some((f) => f.name === 'Buyer' && f.value === 'MVDTeam'));
  ctx.dcFail = true;
  r = await ctx.agent.post('/api/auth/notify/offer').set('Authorization', A).send(offer).expect(200);
  assert.deepEqual(r.body.channels, { telegram: true, discord: false });
  ctx.tgFail = true;
  r = await ctx.agent.post('/api/auth/notify/offer').set('Authorization', A).send(offer);
  assert.equal(r.status, 502); assert.ok(!JSON.stringify(r.body).includes('discord.com/api'));
  await ctx.agent.post('/api/auth/session').set('Authorization', A).send({}).expect(200);
});

test('discord only (no telegram token) works; nothing configured is not an error', async () => {
  const ctx = mk(); await makeUser(ctx);
  const l = await login(ctx); const A = 'Bearer ' + l.body.accessToken;
  let r = await ctx.agent.post('/api/auth/notify/offer').set('Authorization', A).send(offer).expect(200);
  assert.equal(r.body.sent, false);
  await ctx.agent.post('/api/auth/discord').set('Authorization', A).send({ webhookUrl: HOOK }).expect(200);
  r = await ctx.agent.post('/api/auth/notify/offer').set('Authorization', A).send(offer).expect(200);
  assert.equal(r.body.sent, true); assert.deepEqual(r.body.channels, { telegram: null, discord: true });
});
