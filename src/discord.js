'use strict';
// Per-account Discord channel webhook (the user creates it in Discord: channel settings > Integrations > Webhooks).
// The webhook URL is a secret (anyone with it can post): it is never logged, never put in an error, and never sent back whole.
const WEBHOOK = /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/webhooks\/(\d{15,25})\/([A-Za-z0-9_-]{30,120})$/;

function parseWebhook(v) {
  const m = WEBHOOK.exec(String(v == null ? '' : v).trim());
  return m ? { url: m[0], id: m[1] } : null;
}
// shown to the owner so the page can say "saved" without exposing the secret part
const maskWebhook = (url) => { const m = WEBHOOK.exec(String(url || '')); return m ? 'https://discord.com/api/webhooks/' + m[1] + '/…' + m[2].slice(-4) : null; };

const clip = (s, n) => { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

// same input as telegram.formatOffer
function offerPayload(o) {
  o = o || {};
  const fields = [];
  const add = (name, value, inline) => { if (value != null && String(value).trim() !== '' && fields.length < 25) fields.push({ name: clip(name, 80), value: clip(value, 900), inline: !!inline }); };
  add('Game', o.game, true); add('Request', o.request, true); add('Price', o.price, true); add('Delivery', o.delivery, true); add('Buyer', o.buyer, true);
  const d = Array.isArray(o.details) ? o.details : Object.entries(o.details && typeof o.details === 'object' ? o.details : {});
  d.slice(0, 15).forEach((p) => { if (Array.isArray(p)) add(p[0], p[1], true); });
  if (o.message) add('Message', o.message, false);
  const e = { title: 'New offer sent', color: 0xF5B63A, fields };
  if (typeof o.link === 'string' && /^https:\/\/[^\s"<>]{1,500}$/.test(o.link)) { e.url = o.link; e.description = '[Open request](' + o.link + ')'; }
  return { username: 'Autorado_Boost', allowed_mentions: { parse: [] }, embeds: [e] };
}
const testPayload = (store) => ({ username: 'Autorado_Boost', allowed_mentions: { parse: [] }, content: 'Test message from Autorado_Boost. Offers for ' + clip(String(store || '').replace(/[@`*_~|>]/g, ''), 60) + ' will arrive in this channel.' });

function createDiscord(fetchImpl) {
  const f = fetchImpl || ((...a) => fetch(...a));
  async function send(url, payload) {
    if (!parseWebhook(url)) return { ok: false, code: 'DISCORD_FAILED', status: 0, description: 'bad webhook' };
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), 8000) : null;
    try {
      const r = await f(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctl && ctl.signal, redirect: 'error' });
      if (r.ok) return { ok: true };
      return { ok: false, code: 'DISCORD_FAILED', status: r.status, description: r.status === 404 ? 'webhook deleted' : r.status === 429 ? 'rate limited' : 'refused' };
    } catch (e) { return { ok: false, code: 'DISCORD_FAILED', status: 0, description: 'network' }; }
    finally { if (t) clearTimeout(t); }
  }
  return { send };
}

module.exports = { createDiscord, parseWebhook, maskWebhook, offerPayload, testPayload };
