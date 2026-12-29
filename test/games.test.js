'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'); const os = require('os'); const path = require('path');
const { setup, adminAgent, makeUser, login, H } = require('./helpers');

function catalogFile(entries) {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cat-')), 'games-catalog.json');
  fs.writeFileSync(f, JSON.stringify(entries)); return f;
}
const SEED = [{ id: 17, name: 'League of Legends', slug: 'lol' }, { id: '42', name: 'Rocket Racers' }, { id: 5, name: 'Valorant', slug: 'valorant' }, { id: 'x', name: 'Broken' }, { id: 0, name: 'World of Warcraft', slug: 'wow', alias: 'wow-power-leveling' }];

test('no catalog: legacy slugs still work, no ids', async () => {
  const c = setup({ GAMES_CATALOG_PATH: '/nonexistent/x.json' });
  await makeUser(c, { games: ['lol'] });
  const r = await login(c).expect(200);
  assert.deepEqual(r.body.profile.games, ['lol']); assert.deepEqual(r.body.profile.gameIds, []);
});

test('seed file: ids returned next to slugs, invalid entries ignored, slug generated', async () => {
  const c = setup({ GAMES_CATALOG_PATH: catalogFile(SEED) });
  const { adm } = await makeUser(c, { games: ['lol', 'rocketracers'] });
  const meta = (await adm.get('/admin/api/meta').expect(200)).body.games;
  assert.deepEqual(meta.map((g) => g.slug).sort(), ['lol', 'rocketracers', 'valorant', 'wow']);
  const r = await login(c).expect(200);
  assert.deepEqual(r.body.profile.games, ['lol', 'rocketracers']);
  assert.deepEqual(r.body.profile.gameIds.sort((a, b) => a - b), [17, 42]);
  assert.equal(r.body.profile.gamesDetail[0].name.length > 0, true);
  const c2 = setup({ GAMES_CATALOG_PATH: catalogFile(SEED) }); await makeUser(c2, { games: ['wow'] });
  const w = await login(c2).expect(200);
  assert.deepEqual(w.body.profile.gameIds, [0]); assert.equal(w.body.profile.gamesDetail[0].alias, 'wow-power-leveling');
  await makeUser(setup({ GAMES_CATALOG_PATH: catalogFile(SEED) }), { games: ['nope'] }).then((x) => assert.equal(x.res.status, 400));
});

test('removing a game takes effect at the next session check', async () => {
  const c = setup({ GAMES_CATALOG_PATH: catalogFile(SEED) });
  const { adm, id } = await makeUser(c, { games: ['lol', 'valorant'] });
  const r = await login(c).expect(200);
  const auth = { Authorization: 'Bearer ' + r.body.accessToken };
  assert.deepEqual((await c.agent.post('/api/auth/session').set(auth).send({}).expect(200)).body.profile.gameIds.sort((a, b) => a - b), [5, 17]);
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ games: ['lol'] }).expect(200);
  assert.deepEqual((await c.agent.post('/api/auth/session').set(auth).send({}).expect(200)).body.profile.gameIds, [17]);
});

test('legacy slug not in the catalog keeps working on old accounts but cannot be newly added', async () => {
  const c = setup({ GAMES_CATALOG_PATH: catalogFile(SEED) });
  const { adm, id } = await makeUser(c, { games: ['lol'] });
  await c.store.updateUser(id, { games: ['lol', 'robrun'] }, { perms: '' }); // an old account: no perms yet
  const r = await login(c).expect(200);
  assert.deepEqual(r.body.profile.games, ['lol', 'robrun']); assert.deepEqual(r.body.profile.gameIds, [17]);
  const u = (await adm.get('/admin/api/users')).body.users[0];
  assert.deepEqual(u.unknownGames, ['robrun']);
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ games: ['lol', 'robrun', 'valorant'] }).expect(200);
  await adm.patch(`/admin/api/users/${id}`).set(H).send({ games: ['lol', 'other'] }).expect(400);
});

test('dashboard add / edit / delete game and conflicts', async () => {
  const c = setup({ GAMES_CATALOG_PATH: catalogFile(SEED) }); const adm = await adminAgent(c);
  const add = await adm.post('/admin/api/games').set(H).send({ id: 99, name: 'New Game' }).expect(201);
  assert.equal(add.body.game.slug, 'newgame');
  await adm.post('/admin/api/games').set(H).send({ id: 100, name: 'New Game' }).expect(409); // slug taken
  await adm.post('/admin/api/games').set(H).send({ id: 99, name: 'Other', slug: 'other' }).expect(409); // id taken
  await adm.post('/admin/api/games').set(H).send({ id: 'abc', name: 'Bad' }).expect(400);
  await adm.post('/admin/api/games').set(H).send({ id: 101, name: '' }).expect(400);
  await adm.put('/admin/api/games/newgame').set(H).send({ name: 'Renamed' }).expect(200);
  await adm.put('/admin/api/games/lol').set(H).send({ name: 'LoL' }).expect(200); // override a file entry
  const meta = (await adm.get('/admin/api/meta')).body.games;
  assert.equal(meta.find((g) => g.slug === 'lol').name, 'LoL'); assert.equal(meta.find((g) => g.slug === 'newgame').id, 99);
  await adm.delete('/admin/api/games/newgame').set(H).expect(200);
  await adm.delete('/admin/api/games/valorant').set(H).expect(404); // file-only entry
  await adm.delete('/admin/api/games/lol').set(H).expect(200); // removes override, file entry returns
  assert.equal((await adm.get('/admin/api/meta')).body.games.find((g) => g.slug === 'lol').name, 'League of Legends');
  await c.agent.post('/admin/api/games').set(H).send({ id: 5, name: 'x' }).expect(401);
});

test('bulk import', async () => {
  const c = setup({ GAMES_CATALOG_PATH: catalogFile([]) }); const adm = await adminAgent(c);
  const r = await adm.post('/admin/api/games/import').set(H).send({ games: [
    { id: 1, name: 'One' }, { id: 2, name: 'Two', slug: 'two' }, { id: 3, name: 'Dup id', slug: 'dup' }, { id: 1, name: 'Clash', slug: 'clash' }, { id: 'z', name: 'bad' }, { id: 2, name: 'Two renamed', slug: 'two' },
  ] }).expect(200);
  // an id that is already known keeps its name/slug and only gains labels, so the clashing id 1 counts as an update now
  assert.equal(r.body.added, 3); assert.equal(r.body.updated, 2); assert.equal(r.body.skipped.length, 1);
  await adm.post('/admin/api/games/import').set(H).send({ games: [] }).expect(400);
});
