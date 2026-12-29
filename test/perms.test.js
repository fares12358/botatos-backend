'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const { setup, makeUser, login, adminAgent, H } = require('./helpers');
const request = require('supertest');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'perm-'));
const cat = path.join(dir, 'c.json'); const sec = path.join(dir, 's.json');
fs.writeFileSync(cat, JSON.stringify([{ id: 17, name: 'League of Legends', slug: 'lol' }, { id: 5, name: 'Valorant', slug: 'valorant' }]));
fs.writeFileSync(sec, JSON.stringify({ items: [{ id: 5, name: 'Valorant' }, { id: 70, name: 'Roblox' }], topups: [{ id: 70, name: 'Roblox' }, { id: 71, name: 'Genshin Impact' }] }));
const S = () => setup({ GAMES_CATALOG_PATH: cat, GAMES_SECTIONS_PATH: sec });

test('catalog labels: boost file + items/topups lists merged by game id', async () => {
  const c = S(); const adm = await adminAgent(c);
  const g = (await adm.get('/admin/api/meta')).body.games; const by = (n) => g.find((x) => x.name === n);
  assert.deepEqual(by('League of Legends').sections, ['boost']);
  assert.deepEqual(by('Valorant').sections, ['boost', 'items']);
  assert.deepEqual(by('Roblox').sections, ['items', 'topups', 'importer']); // id 70 is one of the importer's games
  assert.deepEqual(by('Genshin Impact').sections, ['topups']);
});

test('new account: boost on, items/topups off; permissions per section with games of that label', async () => {
  const c = S(); const { adm, id, res } = await makeUser(c, { games: ['lol'] });
  assert.equal(res.status, 201);
  let p = res.body.user.permissions;
  assert.deepEqual(p.boost, { enabled: true, games: ['lol'], allGames: false }); assert.equal(p.items.enabled, false); assert.equal(p.topups.enabled, false);
  // a topups-only game cannot go in items
  await adm.patch('/admin/api/users/' + id).set(H).send({ permissions: { items: { enabled: true, games: ['genshinimpact'] } } }).expect(400);
  const r = await adm.patch('/admin/api/users/' + id).set(H).send({ permissions: { items: { enabled: true, games: ['roblox', 'valorant'] }, topups: { enabled: true, games: ['genshinimpact'] }, boost: { enabled: false } } }).expect(200);
  p = r.body.user.permissions;
  assert.deepEqual(p.items.games, ['roblox', 'valorant']); assert.equal(p.topups.enabled, true); assert.equal(p.boost.enabled, false);
  assert.equal(r.body.user.autoPricing.items, true); assert.equal(r.body.user.autoPricing.topups, true);
  const l = await login(c).expect(200); const pr = l.body.profile;
  assert.deepEqual(pr.permissions.items.gameIds.sort(), [5, 70]); assert.deepEqual(pr.permissions.topups.gameIds, [71]);
  assert.equal(pr.permissions.boost.enabled, false); assert.deepEqual(pr.games, []); assert.deepEqual(pr.gameIds, []); // boost off: the old fields are empty
  assert.equal(pr.autoPricing.items, true);
  await adm.patch('/admin/api/users/' + id).set(H).send({ permissions: { nope: {} } }).expect(400);
  await adm.patch('/admin/api/users/' + id).set(H).send({ permissions: { boost: { enabled: 'yes' } } }).expect(400);
});

test('old accounts keep what they have: boost on with games, items/topups only where auto pricing was allowed, all games', async () => {
  const c = S(); const { adm, id } = await makeUser(c, { games: ['lol'] });
  await c.store.updateUser(id, { games: ['lol', 'valorant'], autoPricing: { items: true } }, { perms: '' });
  const u = (await adm.get('/admin/api/users')).body.users[0];
  assert.equal(u.legacyPerms, true);
  assert.deepEqual(u.permissions.boost.games, ['lol', 'valorant']); assert.equal(u.permissions.items.enabled, true); assert.equal(u.permissions.items.allGames, true);
  assert.deepEqual(u.permissions.items.games.sort(), ['roblox', 'valorant']); assert.equal(u.permissions.topups.enabled, false);
  const l = await login(c).expect(200);
  assert.equal(l.body.profile.permissions.items.allGames, true); assert.equal(l.body.profile.autoPricing.items, true); assert.equal(l.body.profile.autoPricing.topups, false);
  // the old-style edit (games + autoPricing) still works and turns the account into a stored one
  const r = await adm.patch('/admin/api/users/' + id).set(H).send({ games: ['lol'], autoPricing: { items: false, topups: true, giftcards: true } }).expect(200);
  assert.equal(r.body.user.legacyPerms, false); assert.deepEqual(r.body.user.permissions.boost.games, ['lol']);
  assert.equal(r.body.user.permissions.items.enabled, false); assert.equal(r.body.user.permissions.topups.enabled, true); assert.equal(r.body.user.autoPricing.giftcards, true);
});

test('offer notice refused without the Boost permission', async () => {
  const c = S(); const { adm, id } = await makeUser(c, { games: ['lol'] });
  const l = await login(c).expect(200); const A = 'Bearer ' + l.body.accessToken;
  await c.agent.post('/api/auth/notify/offer').set('Authorization', A).send({ game: 'LoL' }).expect(200);
  await adm.patch('/admin/api/users/' + id).set(H).send({ permissions: { boost: { enabled: false } } }).expect(200);
  const r = await c.agent.post('/api/auth/notify/offer').set('Authorization', A).send({ game: 'LoL' });
  assert.equal(r.status, 403); assert.equal(r.body.code, 'PERMISSION_DENIED');
});

test('import adds labels to a known id without duplicating the game', async () => {
  const c = S(); const adm = await adminAgent(c);
  const r = await adm.post('/admin/api/games/import').set(H).send({ games: [{ id: 17, name: 'LoL again', sections: ['items'] }, { id: 900, name: 'Fresh', sections: ['topups', 'items'] }] }).expect(200);
  assert.equal(r.body.added, 1); assert.equal(r.body.updated, 1);
  const g = (await adm.get('/admin/api/meta')).body.games;
  assert.deepEqual(g.find((x) => x.id === 17).sections, ['boost', 'items']); assert.equal(g.find((x) => x.id === 17).name, 'League of Legends');
  assert.deepEqual(g.find((x) => x.id === 900).sections, ['items', 'topups']);
});

test('admin account: change email and password, other sessions end, env is only the start', async () => {
  const c = setup(); const a = await adminAgent(c); const other = await adminAgent(c);
  await a.get('/admin/api/me').expect(200);
  await a.patch('/admin/api/account').set(H).send({ currentPassword: 'wrong', newPassword: 'BrandNewPass1' }).expect(401);
  await a.patch('/admin/api/account').set(H).send({ currentPassword: 'AdminPass123', newPassword: 'short' }).expect(400);
  await a.patch('/admin/api/account').set(H).send({ currentPassword: 'AdminPass123' }).expect(400);
  const r = await a.patch('/admin/api/account').set(H).send({ currentPassword: 'AdminPass123', email: 'New@Admin.io', newPassword: 'BrandNewPass1' }).expect(200);
  assert.equal(r.body.email, 'new@admin.io');
  assert.equal((await a.get('/admin/api/me').expect(200)).body.email, 'new@admin.io'); // this session continues
  await other.get('/admin/api/me').expect(401); // the other one ended
  const fresh = request(c.app);
  await fresh.post('/admin/api/login').set(H).send({ email: 'admin@test.io', password: 'AdminPass123' }).expect(401);
  await fresh.post('/admin/api/login').set(H).send({ email: 'new@admin.io', password: 'AdminPass123' }).expect(401);
  await fresh.post('/admin/api/login').set(H).send({ email: 'new@admin.io', password: 'BrandNewPass1' }).expect(200);
});

test('item importer permission: default off, validated, shown in profile and admin view', async () => {
  const c = S(); const { adm, id, res } = await makeUser(c, { games: ['lol'] });
  assert.deepEqual(res.body.user.permissions.importer, { enabled: false, perDay: 100, games: [] });
  assert.deepEqual((await login(c).expect(200)).body.profile.permissions.importer, { enabled: false, perDay: 100, gameIds: [], games: [] });
  for (const bad of [{ perDay: 0 }, { perDay: 1001 }, { perDay: 2.5 }, { perDay: '50' }, { enabled: 'yes' }]) await adm.patch('/admin/api/users/' + id).set(H).send({ permissions: { importer: bad } }).expect(400);
  const r = await adm.patch('/admin/api/users/' + id).set(H).send({ permissions: { importer: { enabled: true, perDay: 250 } } }).expect(200);
  assert.deepEqual(r.body.user.permissions.importer, { enabled: true, perDay: 250, games: [] }); // enabled without games = no games
  assert.deepEqual((await login(c).expect(200)).body.profile.permissions.importer, { enabled: true, perDay: 250, gameIds: [], games: [] });
  // other section edits keep it
  await adm.patch('/admin/api/users/' + id).set(H).send({ permissions: { boost: { enabled: false } } }).expect(200);
  assert.deepEqual((await adm.get('/admin/api/users')).body.users[0].permissions.importer, { enabled: true, perDay: 250, games: [] });
  // old accounts: off
  await c.store.updateUser(id, {}, { perms: '' });
  assert.equal((await adm.get('/admin/api/users')).body.users[0].permissions.importer.enabled, false);
});

test('importer allowed games: only importer-labelled games, returned with ids in the profile', async () => {
  const c = S(); const { adm, id } = await makeUser(c, { games: ['lol'] });
  await adm.patch('/admin/api/users/' + id).set(H).send({ permissions: { importer: { enabled: true, games: ['valorant'] } } }).expect(400); // not an importer game
  await adm.patch('/admin/api/users/' + id).set(H).send({ permissions: { importer: { games: 'roblox' } } }).expect(400);
  const r = await adm.patch('/admin/api/users/' + id).set(H).send({ permissions: { importer: { enabled: true, perDay: 40, games: ['roblox'] } } }).expect(200);
  assert.deepEqual(r.body.user.permissions.importer, { enabled: true, perDay: 40, games: ['roblox'] });
  const pi = (await login(c).expect(200)).body.profile.permissions.importer;
  assert.equal(pi.enabled, true); assert.deepEqual(pi.gameIds, [70]); assert.equal(pi.games[0].slug, 'roblox');
  await adm.patch('/admin/api/users/' + id).set(H).send({ permissions: { importer: { enabled: false } } }).expect(200);
  assert.deepEqual((await login(c).expect(200)).body.profile.permissions.importer.gameIds, []); // off = no games returned
});
