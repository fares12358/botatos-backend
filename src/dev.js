'use strict';
// Local dev server: `npm start` (reads .env). Not used on Vercel.
require('dotenv').config();
const { getConfig, validateConfig } = require('./config');
const { createApp } = require('./app');
const { createMongoStore } = require('./store.mongo');
const { createMailer } = require('./mailer');

const config = getConfig();
const problems = validateConfig(config);
if (problems.length) { console.error('Fix .env:\n - ' + problems.join('\n - ')); process.exit(1); }
const app = createApp({ store: createMongoStore(config), mailer: createMailer(config), config });
const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`Backend on http://localhost:${port}  (dashboard: /admin)`));
