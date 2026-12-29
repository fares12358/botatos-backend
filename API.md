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

## Games catalog and `gameIds`
The catalog is the list of Eldorado boosting games: `{ id (Eldorado game id, number, 0 is valid), name, slug, alias? }`. Source: `games-catalog.json` in the backend folder (read-only seed, shipped with the deploy) plus games the admin adds/edits in the dashboard (stored in MongoDB, they override the file by slug). Dashboard > "Games catalog": search, add (name + id), edit, import a JSON list.
An account's allowed games are stored as **slugs** (so old accounts such as `lol` keep working with no migration). `profile` in the login, `/api/auth/session` and `/api/auth/refresh` answers contains:
```json
"games": ["lol", "cs2"],
"gameIds": [17, 20],
"gamesDetail": [{ "id": 17, "slug": "lol", "name": "League of Legends", "alias": "league-of-legends-boosting" }]
```
- `gameIds` (numbers) come from the catalog for every allowed slug the catalog knows. A slug the catalog does not know (old value) stays in `games` and has no id: use the slug fallback only for that case.
- The extension must match by `gameIds` and refuse to add or run any game whose id is not listed. When the admin removes a game from an account, the next `/api/auth/session` answer has a shorter `gameIds`: the extension forces that game offline (it must not run it).
- Admin API: `GET /admin/api/meta` (catalog list), `POST /admin/api/games {id, name, slug?, alias?}`, `PUT /admin/api/games/:slug`, `DELETE /admin/api/games/:slug` (removes the dashboard entry or edit only), `POST /admin/api/games/import {games:[...]}`.

## Games
The valid slugs are the catalog's (see above). The old fixed list (`lol, tft, ...`) is only a fallback when there is no catalog at all. The extension must refuse to add or run any game not allowed by the account (`profile.gameIds`; slug fallback only when `gameIds` is missing).

## Admin (dashboard only, not for the extension)
`/admin` (HTML), `/admin/api/*` with httpOnly cookie + header `X-Requested-With: dashboard`.

## Telegram (v0.6.0)

One bot for the whole service. Its token is `TELEGRAM_BOT_TOKEN` in the server env (never in the extension). Each account has its own `telegramChatId`, set by the admin in the dashboard (account form). `profile.telegram` (bool) is true when the server has the token AND this account has a chat id.

Linking: set `TELEGRAM_WEBHOOK_SECRET`, then once call Telegram `setWebhook?url=https://<host>/api/telegram/webhook/<secret>`. Anyone who presses Start on the bot gets "Your chat id is N"; the admin pastes it on the account. (The user must press Start before the bot can write to them.)

### POST /api/auth/notify/offer
`Authorization: Bearer <accessToken>`. The extension calls it only after an offer was really sent. Body (all optional strings, server escapes and caps them):
`{ game, request, price, delivery, buyer, details: { "Label": "value", ... } | [["Label","value"],...], message, link }`
- 200 `{ ok:true, sent:true }`
- 200 `{ ok:true, sent:false, reason:"NO_CHAT_ID" | "TELEGRAM_OFF" }` (nothing to do; do not retry)
- 502 `TELEGRAM_FAILED` (Telegram refused; the session is untouched; the bot should not stop because of it)
- 401/403 as for `/session` (a disabled or expired account cannot notify)

Admin: `PATCH /admin/api/users/:id { telegramChatId }` ("" clears), `POST /admin/api/users/:id/telegram-test`.

## Session end history
Every server-side end of a session adds a history event `type:"session_end"` with `reason`: `LOGOUT_BY_EXTENSION`, `ADMIN_FORCE_LOGOUT`, `ADMIN_EDIT`, `PASSWORD_RESET`, `ACCOUNT_DISABLED`, `SUBSCRIPTION_EXPIRED`, `ACCOUNT_BANNED`, `UPDATE_REQUIRED`. Shown in the dashboard history.

## `release` object (login, /session, /refresh 200 answers)
Top level, next to `profile`: `release: { latest, behind, forced, allowedOlder, minVersion }` or `null` when no release is registered.
- `latest`: newest registered version. `behind`: how many registered releases are newer than the version the extension sent (0 = latest; 0 too if the version is unknown). `forced`: the Force update switch. `allowedOlder` and `minVersion`: numbers/strings only when `forced` is true, otherwise `null`.
- Releases left before cut-off = `allowedOlder - behind` (when forced).
- The version comes from `integrity.version` in the body; `/refresh` has no integrity, so the server uses the version remembered from login/session.

## Telegram: the user's own chat id
`Authorization: Bearer <accessToken>`.
- `profile.telegramChatId` (string or null) next to `profile.telegram`.
- `POST /api/auth/telegram { chatId: "123456789" | "" }` saves or clears the caller's chat id (digits, optional leading `-`, 5-20 chars; else 400 `INVALID_CHAT_ID`). 200 `{ ok:true, profile }`.
- `POST /api/auth/telegram/test` sends a test message to it: 200 `{ ok:true, sent:true }` | `{ ok:true, sent:false, reason:"NO_CHAT_ID"|"TELEGRAM_OFF" }`, 502 `TELEGRAM_FAILED`.
The admin can still edit it in the dashboard.

## Discord (v0.7.0)
Same idea as Telegram, but there is no shared bot: each account sets its own channel webhook URL (Discord: channel settings > Integrations > Webhooks > New webhook > Copy URL). The URL is a secret: the server never sends it back whole.
`Authorization: Bearer <accessToken>`
- `profile.discord` (bool) and `profile.discordWebhook` (masked string like `https://discord.com/api/webhooks/<id>/…abcd`, or null) in login/session/refresh answers.
- `POST /api/auth/discord { webhookUrl: "https://discord.com/api/webhooks/<id>/<token>" | "" }` saves or clears. Only discord.com / discordapp.com (also ptb./canary.) webhook URLs are accepted, else 400 `INVALID_WEBHOOK`. 200 `{ ok:true, profile }`.
- `POST /api/auth/discord/test` -> 200 `{ ok:true, sent:true }` | `{ ok:true, sent:false, reason:"NO_WEBHOOK" }`, 502 `DISCORD_FAILED`.
- `POST /api/auth/notify/offer` now sends to every channel the account has (Telegram chat, Discord webhook). 200 `{ ok:true, sent:true, channels:{ telegram: true|false|null, discord: true|false|null } }` (null = not set up; false = that channel failed). 200 `{ sent:false, reason }` when nothing is set up. 502 only when every configured channel failed (`TELEGRAM_FAILED` or `DISCORD_FAILED`, with `channels`). Never affects the session; do not stop the bot.
- Mentions in the message never ping anyone (`allowed_mentions.parse = []`).

## Silent sign-in again: `resumeKey` and `/resume` (v0.8.0)
Login and resume answers carry `resumeKey` (string, a secret bound to the account AND the deviceId). Keep it next to the tokens (chrome.storage.local, never log it).
`POST /api/auth/resume { deviceId, resumeKey, deviceName?, storeName?, integrity? }` (no Bearer) = same answer as login (new tokens + a NEW `resumeKey`, the old one stops working), without the password. Use it when a call answered 401 `SESSION_REPLACED` / `SESSION_EXPIRED` / `UNAUTHORIZED` and the refresh did not help, or the stored session is gone but the resumeKey is still there.
- 401 `RESUME_INVALID`: key unknown, replaced, or from another device: show the login form.
- It also answers like login: 403 `ACCOUNT_BANNED`, `UPDATE_REQUIRED`, `ACCOUNT_DISABLED`, `SUBSCRIPTION_EXPIRED`, `STORE_MISMATCH`, 409 `VERSION_UNKNOWN`, 400 `INTEGRITY_REQUIRED` (treat exactly as at login, do not retry).
- The server deletes the key on: extension logout, admin force logout, admin edit that kicks (email, store, password, disable), password reset, ban. A login on another device replaces it, so resume can never take the seat from another device.
- The extension must DELETE its stored resumeKey when the person presses Log out, and on ACCOUNT_BANNED / UPDATE_REQUIRED / RESUME_INVALID. Try resume at most once per failure (no loops).

## Admin dashboard session (v0.8.0)
The admin cookie is a sliding session: 12 h, renewed automatically on use when less than 6 h are left, with a hard cap of 7 days after the real login. The open dashboard polls every 30 s, so it stays signed in while it is open.


## Auto pricing switch (0.9.0)

Per account and per kind of listing: `autoPricing: { items, accounts, currency, topups, giftcards }` (booleans, all false by default). Admin API: send it on `POST /admin/api/users` or `PATCH /admin/api/users/:id` (partial objects keep the other values; unknown keys or non-booleans give 400; no forced logout). Users see it as `profile.autoPricing` on login, refresh and session checks. The extension treats a missing field as not allowed.


## Admin edits and the extension session (0.9.1)

Saving the dashboard form sends the whole form. Email or store name only count when they really change. A real change drops the seat but keeps the resume key, so the extension signs in again by itself (the store is checked again by /resume). Disabling the account, a new password, a ban and a force logout still end silent sign-in.

## Permissions (v0.10.0)

Three independent sections: `boost`, `items`, `topups`. Login, session, refresh and resume answers carry
`profile.permissions = { boost|items|topups: { enabled, allGames, gameIds:[N], games:[{id,slug,name,alias}] } }`.
- A section with `enabled:false` must not appear in the extension, must not open by route, and must not render. Disabled `boost` also stops the bot.
- Old fields stay: `games`, `gameIds`, `gamesDetail` equal the Boost values (empty when Boost is off). `autoPricing.items` / `autoPricing.topups` equal `permissions.items.enabled` / `permissions.topups.enabled`.
- `allGames:true` marks an account still on old-style permissions (Items/Top-ups enabled only where auto pricing was allowed, all games of that section).
- `POST /api/auth/notify/offer` answers 403 `PERMISSION_DENIED` (`section:"boost"`) when Boost is off.
- Game catalog entries carry `sections` (subset of boost, items, topups); Items/Top-ups lists are merged from `games-sections.json`.

Item importer (not a game section): `permissions.importer = { enabled:false (default), perDay:100 (1 to 1000, whole number), gameIds:[N], games:[{id,slug,name,alias}] }` in the profile (games empty when off; enabled with no games = no games allowed); a missing key means off. Allowed games are those labelled `importer` in the catalog: Roblox 70, Arc Raiders 319, Murder Mystery 2 204, Blox Fruits 202, ROB RUN 515, Roblox Rivals 207, Adopt Me 201, Steal an Egg 452. Admin sends `permissions.importer.games:[slug]`. Edited with `permissions.importer` on the admin routes; bad values answer 400.

Admin: `permissions:{boost:{enabled,games:[slug]},...}` on `POST /admin/api/users` and `PATCH /admin/api/users/:id`; `PATCH /admin/api/account {currentPassword, email?, newPassword?}` (signs out other admin sessions).
## POST /api/auth/password   (Authorization: Bearer accessToken)
Change the password while logged in. Body `{ currentPassword, newPassword }` (new: 8-72 chars). 200 `{ ok:true, message }`.
This device stays signed in (seat, tokens and resume key are kept; other devices cannot be signed in at the same time anyway). A pending forgot-password code is dropped.
Errors: 400 `INVALID_INPUT` (no current password, new password not 8-72 chars) | `SAME_PASSWORD`, 401 (no or bad token, `SESSION_REPLACED`), 403 `WRONG_PASSWORD` | the usual account problems (`ACCOUNT_DISABLED`, `SUBSCRIPTION_EXPIRED`, ...), 429 `RATE_LIMITED` (30 per IP and 8 wrong tries per account in 15 minutes).
