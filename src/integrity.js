'use strict';
const crypto = require('crypto');

const HEX64 = /^[0-9a-f]{64}$/;
const VERSION = /^[0-9A-Za-z][0-9A-Za-z.+_-]{0,31}$/;
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

// bundleHash = sha256 of "path:hash" lines, sorted by path (code-point order), joined with "\n" (no trailing newline).
function bundleHash(files) {
  return sha256(Object.keys(files).sort().map((p) => `${p}:${files[p]}`).join('\n'));
}

// Validates a files map: {relative/path: sha256hex}. Returns the clean map or null.
function cleanFiles(files) {
  if (!files || typeof files !== 'object' || Array.isArray(files)) return null;
  const keys = Object.keys(files);
  if (!keys.length || keys.length > 300) return null;
  const out = {};
  for (const k of keys) {
    const v = files[k];
    if (typeof k !== 'string' || k.length > 200 || k.includes('\n') || k.includes(':') && /^[a-zA-Z]:/.test(k)) return null;
    if (typeof v !== 'string' || !HEX64.test(v)) return null;
    out[k] = v;
  }
  return out;
}

// Paths that differ between the official files and the reported ones (changed, missing or extra).
function diffFiles(official, reported) {
  const out = [];
  for (const p of Object.keys(official)) {
    if (!reported[p]) out.push({ path: p, kind: 'missing' });
    else if (reported[p] !== official[p]) out.push({ path: p, kind: 'changed' });
  }
  for (const p of Object.keys(reported)) if (!official[p]) out.push({ path: p, kind: 'extra' });
  return out;
}

module.exports = { HEX64, VERSION, sha256, bundleHash, cleanFiles, diffFiles };
