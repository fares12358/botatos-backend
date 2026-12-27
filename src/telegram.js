'use strict';
// One Telegram bot for the whole service (token in env TELEGRAM_BOT_TOKEN). Each account has its own chat id.
// The token is never logged and never put in an error message.
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clip = (s, n) => { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const CHAT_ID = /^-?\d{5,20}$/;

// o = { game, request, price, delivery, buyer, details: {label: value} | [[label, value]], message, link }
function formatOffer(o) {
  o = o || {};
  const L = [];
  L.push('<b>New offer sent</b>');
  const row = (k, v) => { if (v != null && String(v).trim() !== '') L.push('<b>' + esc(clip(k, 40)) + ':</b> ' + esc(clip(v, 500))); };
  row('Game', o.game); row('Request', o.request); row('Price', o.price); row('Delivery', o.delivery); row('Buyer', o.buyer);
  const d = Array.isArray(o.details) ? o.details : Object.entries(o.details && typeof o.details === 'object' ? o.details : {});
  d.slice(0, 30).forEach((p) => { if (Array.isArray(p)) row(p[0], p[1]); });
  if (o.message) L.push('\n<b>Message:</b>\n' + esc(clip(o.message, 1000)));
  if (typeof o.link === 'string' && /^https:\/\/[^\s"<>]{1,500}$/.test(o.link)) L.push('\n<a href="' + esc(o.link) + '">Open request</a>');
  return clip(L.join('\n'), 4000);
}

function createTelegram(config, fetchImpl) {
  const token = config.telegramToken || '';
  const f = fetchImpl || ((...a) => fetch(...a));
  async function call(method, body) {
    if (!token) return { ok: false, code: 'TELEGRAM_OFF' };
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), 8000) : null;
    try {
      const r = await f('https://api.telegram.org/bot' + token + '/' + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl && ctl.signal });
      let j = {}; try { j = await r.json(); } catch (e) { /* empty */ }
      if (r.ok && j.ok) return { ok: true };
      return { ok: false, code: 'TELEGRAM_FAILED', status: r.status, description: clip(j.description || '', 200).replace(token, '***') };
    } catch (e) { return { ok: false, code: 'TELEGRAM_FAILED', status: 0, description: 'network' }; }
    finally { if (t) clearTimeout(t); }
  }
  return {
    enabled: !!token,
    send: (chatId, text, extra) => call('sendMessage', Object.assign({ chat_id: String(chatId), text, parse_mode: 'HTML', disable_web_page_preview: true }, extra || {})),
  };
}

module.exports = { createTelegram, formatOffer, CHAT_ID, esc };
