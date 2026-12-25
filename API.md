# Botatos backend: extension API contract

Base URL: `https://<your-vercel-domain>` (set once in the extension). All bodies are JSON. Responses: `{ "ok": true, ... }` or `{ "ok": false, "code": "...", "message": "..." }`.
There is **no register**: the admin creates accounts in the dashboard (`/admin`).

## Bot rule (important)
The bot may run **only while** the last `/api/auth/session` call returned 200 and `profile.storeName` matches the Eldorado seller store that is open in the browser, and the game being run is in `profile.games`.
**Stop the bot** on: any 401/403 (incl. `ACCOUNT_BANNED`), `SUBSCRIPTION_EXPIRED`, `STORE_MISMATCH`, `SESSION_REPLACED`, or when the server is unreachable for more than ~10 minutes (grace of 2 failed heartbeats is fine). Resume only after a fresh successful login/session.

## Device
Extension generates a random `deviceId` once (`crypto.randomUUID()`, kept in `chrome.storage.local`) and sends it on login. One account = one active device. Login from a different `deviceId` while a session exists returns 409 until the first device logs out (or the admin forces logout). Same `deviceId` may log in again (replaces its own session).

## POST /api/auth/login
Body: `{ email, password, deviceId, deviceName?, storeName?, integrity }` (`storeName` = Eldorado seller name currently open; recommended, checked case-insensitively).
200: `{ ok, accessToken, expiresIn (sec, default 900), refreshToken, profile }`
Errors: 400 `INVALID_INPUT`, 401 `INVALID_CREDENTIALS`, 403 `ACCOUNT_DISABLED` | `SUBSCRIPTION_EXPIRED` | `STORE_MISMATCH`, 409 `ALREADY_LOGGED_IN` (`device: {name,lastSeen}`), 429 `RATE_LIMITED`.

`profile`: `{ email, storeName, games: ["lol", ...], permanent: bool, expiresAt: ISO|null, serverTime: ISO }`

## POST /api/auth/session   (Authorization: Bearer accessToken)
Heartbeat + entitlement check. Call at start and every ~5 minutes and before each live action batch. Body `{ storeName?, integrity }`.
200: `{ ok, profile }`. 401 `TOKEN_EXPIRED` (call refresh) | `SESSION_REPLACED` | `UNAUTHORIZED`. 403 `SUBSCRIPTION_EXPIRED` | `ACCOUNT_DISABLED` | `STORE_MISMATCH`.

## POST /api/auth/refresh
Body: `{ refreshToken }`. 200: same shape as login (new `accessToken` AND a new `refreshToken`; the old refresh token stops working, store the new one).
401 `SESSION_REPLACED` | `SESSION_EXPIRED` (login again).

## POST /api/auth/logout   (Bearer, expired token accepted)
200 `{ ok: true }`. Frees the device seat. Always call it when the user logs out.

## POST /api/auth/forgot
Body `{ email }`. Always 200 (no account enumeration). Sends a 6-digit code (valid 15 min) by email.

## POST /api/auth/reset
Body `{ email, code, newPassword }` (8-72 chars). 200 on success; 400 `INVALID_CODE` (wrong/expired, locks after 5 tries). Also logs out any active device.


## Extension integrity (auto-ban on modified files)
Contract agreed with the extension thread. The extension sends, in the JSON body of **POST /api/auth/login** and **POST /api/auth/session** (every heartbeat):

```json
"integrity": { "version": "0.4.1", "hash": "<64 hex>", "files": { "manifest.json": "<sha256 hex>", "src/content.js": "<sha256 hex>" } }
```
- `files`: every packaged file path (forward slashes, relative to the extension root) -> SHA-256 hex of its bytes. Recommended: it lets the dashboard show which files changed. Max 300 files.
- `hash`: SHA-256 hex of the UTF-8 text made of lines `path:filehash`, sorted by path (code-point order), joined with `\n` (no trailing newline). Reference code: `src/integrity.js` `bundleHash()`.
- Release: `npm run release` in the extension writes `dist/integrity.json` = `{ version, hash, files }`. The admin uploads it in the dashboard (Releases > Register release), or a script posts it to `POST /api/release/register` with header `X-Release-Key` (env `RELEASE_KEY`). One entry per version; the same content is accepted again, different content for an existing version is refused (`VERSION_EXISTS`, delete it first or bump the version). `node scripts/hash-extension.js <dir>` is a reference implementation.

Server decision, in order (after the password / expiry / store checks):
| Situation | Answer | Ban? |
|---|---|---|
| account or its store already banned | 403 `ACCOUNT_BANNED` (`reason`: `FILES_CHANGED` or `STORE_BANNED`) | - |
| `integrity` missing or malformed | 400 `INTEGRITY_REQUIRED` | no |
| `version` not registered | 409 `VERSION_UNKNOWN` | no |
| `hash` (or the hash computed from `files`) differs from the registered one | 403 `ACCOUNT_BANNED`, `reason: FILES_CHANGED` | **yes** |
| matches | normal 200 | - |

A ban: stores time, email, store name, version, changed files (path + changed/missing/extra), where (login/session), device and IP; ends the session; blocks the account **and** any other account using the same store name. The admin sees it under "Banned accounts" (Cairo time) and chooses **Unban** or **Keep banned**. Unban does not remember anything: if the files are still modified the next login bans again.
On `ACCOUNT_BANNED` the extension must stop the bot, clear tokens and show the message. On `VERSION_UNKNOWN` / `INTEGRITY_REQUIRED` show "update the extension" and do not retry in a loop.
Set `INTEGRITY_MODE=off` on the server to disable the check (testing/rollout). Note: this is tamper *detection* done by code the user controls; it stops casual edits, not a determined attacker who rewrites the check.

## Forced update (old versions)
The admin can switch "Force update" on (dashboard > Releases) and set "allowed older versions" N (default 5, 0 = newest only). The newest registered release (semver order, so 1.10.0 > 1.2.0) plus the N releases before it may use the service. With the switch off every registered version works.
A version outside the allowed set gets **403 `UPDATE_REQUIRED`** at login and at `/api/auth/session` (the session is ended), body: `{ ok:false, code:"UPDATE_REQUIRED", message, version, latest, minVersion }`. It never bans. Order of checks: ban state, integrity (a modified old version is still banned, an unregistered one gets `VERSION_UNKNOWN`), then the update policy.
On `UPDATE_REQUIRED` the extension must stop the bot, clear tokens, and tell the user to update to `latest` (do not retry in a loop). Admin API: `GET /admin/api/releases` (also returns `policy` and each release `state`: latest / allowed / blocked), `PUT /admin/api/settings {forceUpdate?: bool, allowedOlder?: 0-50}`.

## Games
Ids: `lol, tft, wildrift, valorant, cs2, dota2, overwatch2, apex, rocketleague, wow, fortnite, rainbow6, marvelrivals, mobilelegends` (+ `EXTRA_GAMES` env). The extension must refuse to add/activate any game not in `profile.games`.

## Admin (dashboard only, not for the extension)
`/admin` (HTML), `/admin/api/*` with httpOnly cookie + header `X-Requested-With: dashboard`.
