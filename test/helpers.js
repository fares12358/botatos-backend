'use strict';
const request = require('supertest');
const { createApp } = require('../src/app');
const { createMemoryStore } = require('../src/store.memory');
const { getConfig } = require('../src/config');

function setup(over = {}) {
  const config = getConfig({
    MONGODB_URI: 'x', JWT_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@test.io', ADMIN_PASSWORD: 'AdminPass123', INTEGRITY_MODE: 'off', GAMES_SECTIONS_PATH: '/nonexistent/none.json',
    ...over,
  });
  const store = createMemoryStore();
  const sent = [];
  const mailer = { async sendResetCode(to, code) { sent.push({ to, code }); } };
  const app = createApp({ store, mailer, config });
  return { app, store, sent, config, agent: request(app) };
}

async function adminAgent(ctx) {
  const a = request.agent(ctx.app);
  await a.post('/admin/api/login').set('X-Requested-With', 'dashboard').send({ email: 'admin@test.io', password: 'AdminPass123' }).expect(200);
  return a;
}
const H = { 'X-Requested-With': 'dashboard' };

async function makeUser(ctx, over = {}) {
  const adm = await adminAgent(ctx);
  const r = await adm.post('/admin/api/users').set(H).send({
    email: 'u@test.io', password: 'UserPass123', storeName: 'MyStore', games: ['lol'], permanent: true, ...over,
  });
  return { adm, res: r, id: r.body.user && r.body.user.id };
}
const login = (ctx, over = {}) => ctx.agent.post('/api/auth/login').send({ email: 'u@test.io', password: 'UserPass123', deviceId: 'device-aaaaaaaa', deviceName: 'PC1', ...over });

module.exports = { setup, adminAgent, makeUser, login, H };
