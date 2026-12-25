'use strict';
const fs = require('fs');
const path = require('path');

// Legacy slugs, used only when there is no catalog at all (no games-catalog.json and nothing added in the dashboard).
const BASE = ['lol', 'tft', 'wildrift', 'valorant', 'cs2', 'dota2', 'overwatch2', 'apex', 'rocketleague', 'wow', 'fortnite', 'rainbow6', 'marvelrivals', 'mobilelegends']
  .map((slug) => ({ slug, id: null, name: slug }));

const SLUG_RE = /^[a-z0-9][a-z0-9_-]{1,31}$/;
const slugify = (name) => String(name).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 32);

// Entry = { id: non-negative integer (Eldorado game id, 0 is valid), name, slug, alias? (Eldorado url alias) }. slug is generated from the name when missing.
function normEntry(e) {
  if (!e || typeof e !== 'object') return null;
  const id = typeof e.id === 'string' && /^\d+$/.test(e.id.trim()) ? Number(e.id) : e.id;
  if (!Number.isInteger(id) || id < 0) return null;
  const name = typeof e.name === 'string' ? e.name.trim().replace(/\s+/g, ' ') : '';
  if (!name || name.length > 80) return null;
  let slug = typeof e.slug === 'string' ? e.slug.trim().toLowerCase() : '';
  if (!slug) slug = slugify(name);
  if (!SLUG_RE.test(slug)) return null;
  const out = { id, name, slug };
  if (typeof e.alias === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(e.alias.trim().toLowerCase())) out.alias = e.alias.trim().toLowerCase();
  return out;
}

const seedCache = new Map();
function loadSeed(file) {
  try {
    const st = fs.statSync(file);
    const c = seedCache.get(file);
    if (c && c.mtime === st.mtimeMs) return c.list;
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    const list = (Array.isArray(raw) ? raw : raw.games || []).map(normEntry).filter(Boolean);
    seedCache.set(file, { mtime: st.mtimeMs, list });
    return list;
  } catch (e) { return []; }
}

// Seed file entries, overridden by dashboard (DB) entries with the same slug.
function buildCatalog(dbDocs, seedFile, extraEnv) {
  const m = new Map();
  for (const e of loadSeed(seedFile)) m.set(e.slug, { ...e, src: 'file' });
  for (const d of dbDocs || []) { const e = normEntry(d); if (e) m.set(e.slug, { ...e, src: m.has(e.slug) ? 'both' : 'db' }); }
  if (!m.size) {
    for (const b of BASE) m.set(b.slug, { ...b, src: 'legacy' });
    String(extraEnv || '').split(',').map((s) => s.trim().toLowerCase()).filter((s) => SLUG_RE.test(s)).forEach((s) => { if (!m.has(s)) m.set(s, { slug: s, id: null, name: s, src: 'legacy' }); });
  }
  const list = [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { list, bySlug: new Map(list.map((g) => [g.slug, g])), byId: new Map(list.filter((g) => g.id != null).map((g) => [g.id, g])) };
}

module.exports = { buildCatalog, normEntry, slugify, SLUG_RE, seedFile: (root) => path.join(root, 'games-catalog.json') };
