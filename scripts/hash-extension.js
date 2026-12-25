#!/usr/bin/env node
'use strict';
// Reference tool: hashes an extension folder and writes {version, hash, files} (same format as the extension's dist/integrity.json).
//   node scripts/hash-extension.js <extensionDir> [--out integrity.json] [--register]
// --register needs BACKEND_URL and RELEASE_KEY in the environment (never printed).
const fs = require('fs');
const path = require('path');
const { sha256, bundleHash } = require('../src/integrity');

const EXCLUDE_DIRS = new Set(['node_modules', '.git', 'docs', 'test', 'tests', 'scripts', 'dist']);
const EXCLUDE_FILES = /(^|\/)(\.[^/]*|package(-lock)?\.json|README\.md|.*\.map)$/i;

function walk(dir, base, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!EXCLUDE_DIRS.has(e.name)) walk(path.join(dir, e.name), base + e.name + '/', out); }
    else if (!EXCLUDE_FILES.test(base + e.name)) out.push(base + e.name);
  }
  return out;
}

function build(dir) {
  const files = {};
  for (const rel of walk(dir, '', []).sort()) files[rel] = require('crypto').createHash('sha256').update(fs.readFileSync(path.join(dir, rel))).digest('hex');
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  return { version: manifest.version, hash: bundleHash(files), files };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const dir = args.find((a) => !a.startsWith('--'));
  if (!dir) { console.error('usage: node scripts/hash-extension.js <extensionDir> [--out file] [--register]'); process.exit(1); }
  const rel = build(path.resolve(dir));
  const oi = args.indexOf('--out');
  if (oi >= 0) { fs.mkdirSync(path.dirname(path.resolve(args[oi + 1])), { recursive: true }); fs.writeFileSync(args[oi + 1], JSON.stringify(rel, null, 2)); }
  console.log(`version ${rel.version}  files ${Object.keys(rel.files).length}  hash ${rel.hash}`);
  if (args.includes('--register')) {
    const { BACKEND_URL, RELEASE_KEY } = process.env;
    if (!BACKEND_URL || !RELEASE_KEY) { console.error('set BACKEND_URL and RELEASE_KEY'); process.exit(1); }
    fetch(BACKEND_URL.replace(/\/$/, '') + '/api/release/register', { method: 'POST', headers: { 'content-type': 'application/json', 'x-release-key': RELEASE_KEY }, body: JSON.stringify(rel) })
      .then(async (r) => { console.log('register:', r.status, (await r.json()).code || 'ok'); process.exit(r.ok ? 0 : 1); });
  }
}
module.exports = { build };
