'use strict';
const fs = require('fs');
const path = require('path');

// Legacy slugs, used only when there is no catalog at all (no games-catalog.json and nothing added in the dashboard).
const BASE = ['lol', 'tft', 'wildrift', 'valorant', 'cs2', 'dota2', 'overwatch2', 'apex', 'rocketleague', 'wow', 'fortnite', 'rainbow6', 'marvelrivals', 'mobilelegends']
  .map((slug) => ({ slug, id: null, name: slug }));

const SECTIONS = ['boost', 'items', 'topups'];
// Labels a game can carry: the three sections plus 'importer' (games the item importer supports; it is not a permission section of its own).
const LABELS = [...SECTIONS, 'importer'];
// Eldorado ids the importer supports: Roblox, Arc Raiders, Murder Mystery 2, Blox Fruits, ROB RUN, Roblox Rivals, Adopt Me, Steal an Egg.
const IMPORTER_IDS = new Set([70, 319, 204, 202, 515, 207, 201, 452]);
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
  // where the game works on Eldorado: Boost (boosting requests), Items, Top-ups. Missing = Boost only (the original catalog).
  const sec = Array.isArray(e.sections) ? [...new Set(e.sections.map((x) => String(x).toLowerCase()).filter((x) => LABELS.includes(x)))] : [];
  out.sections = sec.length ? LABELS.filter((x) => sec.includes(x)) : ['boost'];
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
// sectionsFile (games-sections.json, read-only like the seed) = {items:[{id,name}], topups:[{id,name}]}: the games of Eldorado's Items and
// Top-ups sections. A game that is already in the catalog gets the label added; others are added with that label only.
function loadSections(file) {
  try {
    const st = fs.statSync(file); const c = seedCache.get(file);
    if (c && c.mtime === st.mtimeMs) return c.list;
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')); const list = [];
    for (const sec of ['items', 'topups']) for (const g of Array.isArray(raw[sec]) ? raw[sec] : []) {
      const e = normEntry({ id: g.id, name: g.name, slug: g.slug, alias: g.alias, sections: [sec] });
      if (e) list.push({ ...e, section: sec });
    }
    seedCache.set(file, { mtime: st.mtimeMs, list }); return list;
  } catch (e) { return []; }
}
function buildCatalog(dbDocs, seedFile, extraEnv, sectionsFile) {
  const m = new Map();
  for (const e of loadSeed(seedFile)) m.set(e.slug, { ...e, src: 'file' });
  if (sectionsFile) {
    const byId = () => new Map([...m.values()].filter((g) => g.id != null).map((g) => [g.id, g]));
    for (const e of loadSections(sectionsFile)) {
      const have = byId().get(e.id);
      if (have) { if (!have.sections.includes(e.section)) have.sections = LABELS.filter((x) => have.sections.includes(x) || x === e.section); continue; }
      let slug = e.slug; if (m.has(slug)) slug = (slug + e.id).slice(0, 32);
      if (!SLUG_RE.test(slug) || m.has(slug)) continue;
      m.set(slug, { id: e.id, name: e.name, slug, ...(e.alias ? { alias: e.alias } : {}), sections: [e.section], src: 'file' });
    }
  }
  for (const d of dbDocs || []) { const e = normEntry(d); if (e) m.set(e.slug, { ...e, src: m.has(e.slug) ? 'both' : 'db' }); }
  if (!m.size) {
    for (const b of BASE) m.set(b.slug, { ...b, src: 'legacy' });
    String(extraEnv || '').split(',').map((s) => s.trim().toLowerCase()).filter((s) => SLUG_RE.test(s)).forEach((s) => { if (!m.has(s)) m.set(s, { slug: s, id: null, name: s, src: 'legacy' }); });
  }
  for (const g of m.values()) if (IMPORTER_IDS.has(g.id) && !(g.sections || ['boost']).includes('importer')) g.sections = LABELS.filter((x) => (g.sections || ['boost']).includes(x) || x === 'importer');
  const list = [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { list, bySlug: new Map(list.map((g) => [g.slug, g])), byId: new Map(list.filter((g) => g.id != null).map((g) => [g.id, g])) };
}

module.exports = { buildCatalog, normEntry, slugify, SLUG_RE, SECTIONS, LABELS, IMPORTER_IDS, seedFile: (root) => path.join(root, 'games-catalog.json'), sectionsFile: (root) => path.join(root, 'games-sections.json') };
