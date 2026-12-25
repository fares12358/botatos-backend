# Autorado_Boost backend

Express + MongoDB Atlas auth/admin backend for the Autorado_Boost extension. Runs on Vercel serverless (`api/index.js`, `vercel.json`) or locally.

## Run locally
1. `npm install`
2. Copy `.env.example` to `.env` and fill it (Mongo string, JWT_SECRET, admin email/password, Gmail app password).
3. `npm start`, then open http://localhost:3000/admin
4. `npm test` (no database or email needed, uses an in-memory store and a mock mailer).

## Deploy to Vercel
1. Atlas: Network Access must allow `0.0.0.0/0` (Vercel IPs change).
2. `npx vercel` in this folder (or import the folder as a project), then add every variable from `.env.example` under Project > Settings > Environment Variables (Production).
3. Redeploy; open `https://<project>.vercel.app/admin`.

## Security notes
- Passwords bcrypt (cost 12); JWT 15 min + server-side session id checked on every call; refresh token rotated; the DB holds only hashes.
- Rate limits are stored in MongoDB (shared by all serverless instances): login, forgot, reset, admin login.
- Admin: one account from `.env`; httpOnly SameSite=Strict cookie, 2h; use `ADMIN_PASSWORD_HASH` (bcrypt) to avoid a plain password in env.
- Set `SESSION_IDLE_TIMEOUT_MIN` (e.g. 15) if you want a crashed browser to free its seat automatically; default 0 = only logout/force-logout frees it.
- Secrets are never logged. API contract: `API.md`.

## Extension integrity
Each official extension build is registered once (dashboard > Releases, or `POST /api/release/register` with `RELEASE_KEY`). Clients send `integrity {version,hash,files}`; a mismatch with a registered version bans the account and its store; missing/unknown versions are refused without a ban. See `API.md`. Set `INTEGRITY_MODE=off` to disable while rolling out.
