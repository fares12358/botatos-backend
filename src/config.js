'use strict';

function num(v, d) {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}

function getConfig(env = process.env) {
  return {
    mongoUri: env.MONGODB_URI || '',
    mongoDb: env.MONGODB_DB || 'botatos',
    jwtSecret: env.JWT_SECRET || '',
    adminEmail: String(env.ADMIN_EMAIL || '').trim().toLowerCase(),
    adminPassword: env.ADMIN_PASSWORD || '',
    adminPasswordHash: env.ADMIN_PASSWORD_HASH || '',
    smtpUser: env.SMTP_USER || '',
    smtpPass: String(env.SMTP_PASS || '').replace(/\s+/g, ''),
    mailFrom: env.MAIL_FROM || env.SMTP_USER || '',
    accessTokenMin: num(env.ACCESS_TOKEN_MIN, 15),
    refreshTokenDays: num(env.REFRESH_TOKEN_DAYS, 30),
    idleTimeoutMin: num(env.SESSION_IDLE_TIMEOUT_MIN, 0),
    corsOrigins: String(env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
    extraGames: env.EXTRA_GAMES || '',
    integrityMode: String(env.INTEGRITY_MODE || 'enforce').toLowerCase() === 'off' ? 'off' : 'enforce',
    releaseKey: env.RELEASE_KEY || '',
    gamesCatalogPath: env.GAMES_CATALOG_PATH || '',
    gamesSectionsPath: env.GAMES_SECTIONS_PATH || '',
    telegramToken: String(env.TELEGRAM_BOT_TOKEN || '').trim(),
    telegramWebhookSecret: String(env.TELEGRAM_WEBHOOK_SECRET || '').trim(),
    isProd: env.NODE_ENV === 'production' || !!env.VERCEL,
    
  };
}

// Returns a list of problems (never includes secret values).
function validateConfig(c) {
  const p = [];
  if (!c.mongoUri) p.push('MONGODB_URI is missing');
  if (c.jwtSecret.length < 32) p.push('JWT_SECRET must be at least 32 characters');
  if (!c.adminEmail) p.push('ADMIN_EMAIL is missing');
  if (!c.adminPassword && !c.adminPasswordHash) p.push('ADMIN_PASSWORD (or ADMIN_PASSWORD_HASH) is missing');
  return p;
}

module.exports = { getConfig, validateConfig };
