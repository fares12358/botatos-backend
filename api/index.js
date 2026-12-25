'use strict';
// Vercel serverless entry. All routes are rewritten here (see vercel.json).
const { getConfig, validateConfig } = require('../src/config');
const { createApp } = require('../src/app');
const { createMongoStore } = require('../src/store.mongo');
const { createMailer } = require('../src/mailer');

let app;
module.exports = (req, res) => {
  if (!app) {
    const config = getConfig();
    const problems = validateConfig(config);
    if (problems.length) {
      console.error('Config problems:', problems.join('; '));
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      return res.end(JSON.stringify({ ok: false, code: 'CONFIG_ERROR', message: 'Server is not configured' }));
    }
    app = createApp({ store: createMongoStore(config), mailer: createMailer(config), config });
  }
  return app(req, res);
};
