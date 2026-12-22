# Architecture

```
Browser / iOS / Android ──► Expo app (src/, screens in src/web)
   web: Cloudflare Worker "saimantrajapam-web" (src/web/wrangler.jsonc, SSR via expo-server)
   ├─► Sai Commons API ─► Sai Commons Turso, Brevo (auth, registration, OTP, management, feedback)
   └─► Mantra API Worker ─► Mantra Turso (`chants` table)
```

Native projects are generated into `src/ios` and `src/android`
(`npx expo prebuild` from `src/`) and are ignored by Git.

## App (`src/web`)
- `app/` Expo Router (`root` is `web/app` in `src/app.json`): `_layout.tsx`
  (safe area, locale, auth, and app providers), `(tabs)/` dashboard
  (`index.tsx`), breakdown (`breakdown.tsx`), and map (`map.tsx`). The map tab is
  hidden; it opens only on web with `?map=1`.
- `context/` `AuthContext` restores and tracks the Sai Commons session, handles
  cross-app SSO sync, and signs out; `AppContext` loads `/aggregate` and
  `/daily` data, refreshes totals, and sends submissions.
- `services/api.ts` typed public chants client; base URL from
  `EXPO_PUBLIC_API_BASE_URL` (defaults to production). `services/saicommons.ts`
  configures `@saicommons/drawer` with `EXPO_PUBLIC_SAICOMMONS_API_URL` and
  `EXPO_PUBLIC_SAICOMMONS_API_KEY`.
- `components/ProfileDrawer.tsx` wraps the shared `@saicommons/drawer`
  `ProfileDrawer` (with registration, management, language, and optional review
  login); `AppHeader.tsx` renders the title and shared `ProfileButton`.
- `i18n/` supports `en`, `es`, `hi`, `fr`, `it`, `ru`, `te`, and `ta` under
  `translations/<locale>/app.ts`. `LocaleProvider` uses the shared
  `useLanguagePreference`, reads device languages from `expo-localization`, and
  stores the preference locally in AsyncStorage under `@saimantrajapam_locale`.
  The shared drawer strings come from `@saicommons/drawer`.
- `lib/` date helpers, theme colors, and shared screen styles.

## API (`src/api`)
The Worker handles `/api`-prefixed paths as well as direct paths, so the legacy
`app.s9veda.org/api/*` route reaches the same handlers as the custom domain.
Endpoints:
- `GET /aggregate` returns the worldwide `total`, daily totals (`daily`), and
  mapped location totals (`locations` with latitude/longitude) from `chants`.
- `GET /daily?user_id=` returns daily totals for one Sai Commons user;
  `GET /daily?anonymous=true` returns totals for rows without a `user_id`.
- `POST /submit` validates a JSON body with required `date` (not in the future)
  and nonnegative integer `count`, plus optional string `user_id` and `name` for
  attribution. It records geolocation from the request IP (`CF-Connecting-IP`)
  using `ip-api.com` (with an in-memory 24-hour cache; private IPs map to
  Local/Localhost), inserts a row, and returns the inserted record.

The only table is `chants` (`database/schema.sql`: id, user_id, name, date, ip,
country, city, latitude, longitude, count, created_at). Queries go through
Turso's HTTP pipeline API (`turso.ts`). Sai Commons handles sign-in, sessions,
and management directly; the Mantra Worker has no auth or user-management
routes. Attribution fields are not validated by the public Worker and are not
an authorization boundary. Raw backend errors are logged and replaced with
generic error responses.

CORS comes from `ALLOWED_ORIGINS` (`http.ts`): empty or `*` allows all origins;
otherwise entries are exact origins or support wildcard ports and one-level
wildcard subdomains.

## Web on Cloudflare
`expo export -p web` from `src/` produces `src/dist/client` (static assets) and
`src/dist/server` (SSR render and routes manifest). `src/cloudflare/server.mjs`
wires `createRequestHandler({build:'./server'})`; `src/web/wrangler.jsonc`
uploads server files as CommonJS (`.js`), Text (`.json`), and Data (`.map`)
modules because the adapter loads them with dynamic `import()`, and serves the
`saimantrajapam-web` Worker on `saimantrajapam.s9veda.org/*` in zone
`s9veda.org`. The API Worker `saimantrajapam-api` runs separately on the custom
domain `saimantrajapam-api.s9veda.org` and keeps `app.s9veda.org/api/*` for
existing clients.

## Shared profile drawer
The app consumes a pinned tarball, `src/vendor/saicommons-drawer-0.1.3.tgz`,
from the sibling `saicommons` repository. Source changes belong in
`saicommons/packages/drawer/src`, never in `node_modules` or generated files.
Rebuild and sync the tarball, installed copy, and lockfile integrity as
described in `README.md` and `AGENTS.md`.

## Known limitations
- SSR always renders English; the saved locale applies after hydration.
- The API trusts submitted `user_id` and `name` fields for display attribution.
