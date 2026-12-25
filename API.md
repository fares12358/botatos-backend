# Botatos backend: extension API contract

Base URL: `https://<your-vercel-domain>` (set once in the extension). All bodies are JSON. Responses: `{ "ok": true, ... }` or `{ "ok": false, "code": "...", "message": "..." }`.
There is **no register**: the admin creates accounts in the dashboard (`/admin`).

## Bot rule (important)
The bot may run **only while** the last `/api/auth/session` call returned 200 and `profile.storeName` matches the Eldorado seller store that is open in the browser, and the game being run is in `profile.games`.
**Stop the bot** on: any 401/403, `SUBSCRIPTION_EXPIRED`, `STORE_MISMATCH`, `SESSION_REPLACED`, or when the server is unreachable for more than ~10 minutes (grace of 2 failed heartbeats is fine). Resume only after a fresh successful login/session.

## Device
Extension generates a random `deviceId` once (`crypto.randomUUID()`, kept in `chrome.storage.local`) and sends it on login. One account = one active device. Login from a different `deviceId` while a session exists returns 409 until the first device logs out (or the admin forces logout). Same `deviceId` may log in again (replaces its own session).

## POST /api/auth/login
Body: `{ email, password, deviceId, deviceName?, storeName? }` (`storeName` = Eldorado seller name currently open; recommended, checked case-insensitively).
200: `{ ok, accessToken, expiresIn (sec, default 900), refreshToken, profile }`
Errors: 400 `INVALID_INPUT`, 401 `INVALID_CREDENTIALS`, 403 `ACCOUNT_DISABLED` | `SUBSCRIPTION_EXPIRED` | `STORE_MISMATCH`, 409 `ALREADY_LOGGED_IN` (`device: {name,lastSeen}`), 429 `RATE_LIMITED`.

`profile`: `{ email, storeName, games: ["lol", ...], permanent: bool, expiresAt: ISO|null, serverTime: ISO }`

## POST /api/auth/session   (Authorization: Bearer accessToken)
Heartbeat + entitlement check. Call at start and every ~5 minutes and before each live action batch. Optional body `{ storeName }` for the store check.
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

## Games
Ids: `lol, tft, wildrift, valorant, cs2, dota2, overwatch2, apex, rocketleague, wow, fortnite, rainbow6, marvelrivals, mobilelegends` (+ `EXTRA_GAMES` env). The extension must refuse to add/activate any game not in `profile.games`.

## Admin (dashboard only, not for the extension)
`/admin` (HTML), `/admin/api/*` with httpOnly cookie + header `X-Requested-With: dashboard`.
