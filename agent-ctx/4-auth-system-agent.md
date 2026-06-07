# Task 4 - Auth System Agent

## Task: Port GNECT authentication system from Next.js to React Router v7 on Cloudflare Workers

## Source Files Read:
- `/home/z/GNECT_deployments/src/lib/auth.ts` — Original auth with Next.js cookies()
- `/home/z/GNECT_deployments/src/lib/auth-fetch.ts` — Auth-aware fetch helper
- `/home/z/GNECT_deployments/src/lib/store.ts` — Zustand auth + badge store
- `/home/z/GNECT_deployments/src/components/auth/login-form.tsx` — Login UI
- `/home/z/GNECT_deployments/src/components/auth/register-form.tsx` — Registration UI
- `/home/z/GNECT_deployments/src/components/auth/age-gate.tsx` — Age verification
- `/home/z/GNECT_deployments/src/components/auth/seriousness-gate.tsx` — Community rules gate
- `/home/z/GNECT_deployments/src/components/auth/password-warning.tsx` — Password recovery warning

## Existing Project Context (from previous agents):
- Task 2: Foundation — React Router v7 + Cloudflare Workers project setup
- Task 3: Schema & Constants — Drizzle schema (25 tables), Gulf region constants, media helper

## Files Created:

### 1. `app/lib/auth.server.ts` — Server-side auth utilities
- `hashPassword(password)` — bcryptjs with 10 salt rounds
- `verifyPassword(password, hash)` — bcryptjs comparison
- `createSessionToken(userId, jwtSecret)` — jose JWT, 7 day expiry, HS256
- `verifySessionToken(token, jwtSecret)` — jose verification
- `getSessionToken(request)` — Parses cookie header + Authorization header fallback
- `setSessionCookie(token)` — Returns Set-Cookie header value (HttpOnly, Secure, SameSite=Lax, 7 days)
- `clearSessionCookie()` — Returns Set-Cookie header that clears the cookie
- `getCurrentUser(db, request, jwtSecret)` — Full auth flow with banned user handling
- `getUserFromToken(db, token, jwtSecret)` — Same as above but takes token string
- `isAdminCredentials(nickname, password, adminNickname, adminPassword)` — Admin check
- `SafeUser` interface — All user fields exposed to client
- Cookie name: `gnect_session`

### 2. `app/lib/telegram-auth.server.ts` — Telegram Mini App auth
- `verifyTelegramInitData(initData, botToken)` — HMAC-SHA256 verification
- Uses Web Crypto API (native on Workers, not Node.js crypto)
- `TelegramUser` interface (id, first_name, last_name, username, language_code, is_premium, photo_url)

### 3. API Routes

#### `app/routes/api.auth.me.ts` — GET /api/auth/me
- Checks cookie or Authorization header
- Returns user data or `{ ok: false }`

#### `app/routes/api.auth.login.ts` — POST /api/auth/login
- Validates nickname + password
- Auto-promotes to admin if admin credentials match
- Sets session cookie
- Returns user data + JWT token

#### `app/routes/api.auth.register.ts` — POST /api/auth/register
- Honeypot field check (website field)
- Honeypot timing check (min 2 seconds)
- Validates nickname (3-20 chars, alphanumeric+underscore), password (min 6), age (18-120), country, region
- Checks nickname availability
- Hashes password, creates user in D1
- Sets is_admin=true if admin credentials match
- Sets session cookie

#### `app/routes/api.auth.logout.ts` — POST /api/auth/logout
- Clears session cookie
- Returns `{ ok: true }`

#### `app/routes/api.auth.check-nickname.ts` — GET /api/auth/check-nickname?nickname=xxx
- Returns `{ available: boolean }`

### 4. `app/lib/store.ts` — Zustand auth store
- `isAuthenticated`, `user`, `isLoading` state
- `setUser()`, `clearUser()`, `setLoading()`, `hasPremium()` actions
- `User` interface matching server-side SafeUser
- Token helpers: `getStoredToken()`, `setStoredToken()`, `clearStoredToken()` (localStorage)
- `authFetch()` — Auth-aware fetch that adds Authorization header for TMA

### 5. UI Components (Telegram dark theme)

#### `app/components/auth/age-gate.tsx`
- "Are you 18 or older?" with legal disclaimer
- Confirm / Under 18 buttons
- `isAgeConfirmed()` / `setAgeConfirmed()` localStorage helpers
- Telegram dark theme with animated transitions

#### `app/components/auth/seriousness-gate.tsx`
- Password recovery warning (NO recovery, ever)
- Custom checkbox to acknowledge
- "Continue to Register" button (disabled until acknowledged)
- Also exports `CommunityRulesGate` for community expectations

#### `app/components/auth/login-form.tsx`
- Nickname + password inputs
- Show/hide password toggle
- "Sign In" button with loading state
- "Create one" link to switch to register

#### `app/components/auth/register-form.tsx`
- Nickname with real-time availability check (debounced)
- Password + confirm password
- Age, country dropdown (UAE/Saudi Arabia/Qatar), region dropdown (dynamic)
- Role selector (Top/Bottom/Versatile/Vers-Top/Vers-Bottom/Side)
- Honeypot hidden field + timing check
- "Create Account" button with loading state
- "Sign in" link to switch to login

### 6. Updated `app/routes.ts`
- Added all 5 API routes using `route()` from `@react-router/dev/routes`

### 7. Updated `app/routes/home.tsx`
- Full auth flow: Loading → Age Gate → Seriousness Gate → Community Rules → Login/Register → App
- Checks existing session on mount via `/api/auth/me`
- Authenticated app screen with user info card + logout
- Placeholder for future app screens (chats, community, etc.)

### 8. Updated `app/root.tsx`
- Fixed broken `ErrorBoundary` (was using `isRouteErrorResponse` without calling it)
- Removed unused import

### 9. Updated `wrangler.toml`
- Added `migrations_dir = "drizzle/migrations"` to D1 config

## Key Architectural Decisions:
1. **No Next.js cookies()** — Used standard `request.headers.get("cookie")` parsing instead
2. **Set-Cookie via Response headers** — API routes return `Response.json()` with `headers: { "Set-Cookie": ... }`
3. **Web Crypto API** for Telegram auth — native on Workers, no polyfill needed
4. **bcryptjs** with `nodejs_compat` flag — works on Cloudflare Workers
5. **jose** for JWT — native Web Crypto support, perfect for Workers
6. **Path alias `~/`** instead of `@/` — project tsconfig uses `~/*` → `./app/*`
7. **Telegram dark theme** CSS variables — consistent with project's existing `globals.css`

## Testing Results:
- ✅ Homepage renders (HTTP 200)
- ✅ POST /api/auth/register — creates user, sets cookie, returns JWT + user data
- ✅ POST /api/auth/login — verifies credentials, sets cookie, returns JWT + user data
- ✅ Admin registration: is_admin=true when admin credentials match
- ✅ GET /api/auth/me — returns user data with valid token (cookie or Authorization header)
- ✅ GET /api/auth/me — returns {ok:false} when no auth
- ✅ POST /api/auth/logout — clears session cookie
- ✅ GET /api/auth/check-nickname — returns availability
- ✅ Login with wrong password — returns 401
- ✅ D1 migrations applied successfully (118 commands)
- ✅ Set-Cookie headers correctly set on login and logout

## File Map:
```
app/lib/auth.server.ts              — Server auth utilities (bcryptjs, jose, cookies)
app/lib/telegram-auth.server.ts     — Telegram Mini App initData verification
app/lib/store.ts                    — Zustand auth store + authFetch helper
app/components/auth/age-gate.tsx    — Age verification gate
app/components/auth/seriousness-gate.tsx — Password warning + community rules gates
app/components/auth/login-form.tsx  — Login form
app/components/auth/register-form.tsx — Registration form
app/routes/api.auth.me.ts          — GET current user
app/routes/api.auth.login.ts       — POST login
app/routes/api.auth.register.ts    — POST register
app/routes/api.auth.logout.ts      — POST logout
app/routes/api.auth.check-nickname.ts — GET nickname availability
app/routes.ts                      — Updated with API routes
app/routes/home.tsx                — Updated with auth flow
app/root.tsx                       — Fixed ErrorBoundary
wrangler.toml                      — Added migrations_dir
```
