# Architecture

```
Browser / iOS / Android ──► Expo app (src/, screens in src/web)
   web: Cloudflare Worker "saimantrajapam-web" (src/web/cloudflare.config.ts, static single-page app)
   ├─► Sai Commons API ─► Sai Commons Turso, Brevo (auth, registration, OTP, management, feedback)
   └─► Mantra API Worker ─► Mantra Turso (`chants`, `initiatives`)
```

Native projects are generated into `src/ios` and `src/android`
(`npx expo prebuild` from `src/`) and are ignored by Git.

## App (`src/web`)
- `app/` Expo Router (`root` is `web/app` in `src/app.json`): `_layout.tsx`
  (safe area, locale, auth, and app providers), `(tabs)/` dashboard
  (`index.tsx`), and breakdown (`breakdown.tsx`). `locations.tsx` is the
  map tab for administrators and center editors (`components/LocationMap.tsx` over the outline in
  `lib/worldMap.ts`, so no map service is used). `app/initiatives.tsx` (outside the tabs, without the app header) is where
  administrators and editors manage initiatives (`components/InitiativeFormModal.tsx`,
  rules in `lib/initiatives.ts`; center names come from Sai Commons `/v1/centers`).
- `context/` `AuthContext` restores and tracks the Sai Commons session, handles
  cross-app SSO sync, and signs out; `AppContext` loads `/aggregate` and
  `/daily` data and the initiative list, keeps the person's default initiative (AsyncStorage
  `saimantrajapam:default-initiative`), refreshes totals, and sends submissions to it. The
  breakdown reads one initiative's totals itself.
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
- `lib/` date helpers, theme colors, and shared screen styles. UI rules are in
  `DESIGN.md`.

## API (`src/api`)
Endpoints:
- `GET /initiatives` lists every initiative, archived ones included, with `total`
  and `entries`.
- `POST /initiatives`, `PATCH /initiatives/:id`, `DELETE /initiatives/:id`
  (`initiatives.ts`) need a Sai Commons sign-in. Administrators manage all;
  editors manage those whose `center_id` is a center they edit. Fields: `name`
  (required), `description`, `start_date`, `end_date`, `goal`, `max_per_day`,
  `center_id`, `archived`. An initiative with entries cannot be deleted. `general`
  cannot be deleted, dated, or given a center; it can be archived.
- `GET /aggregate`, `GET /daily` and `GET /admin/locations` take an optional
  `initiative_id`; without it they cover every initiative.
- `GET /aggregate` returns the worldwide `total` and daily totals (`daily`) from
  `chants`.
- `GET /daily?user_id=` returns daily totals for one Sai Commons user;
  `GET /daily?anonymous=true` returns totals for rows without a `user_id`.
- `GET /admin/locations` returns users, chants, and per-place counts (one per country
  and city, with average latitude/longitude) to Sai
  Commons administrators, and to center editors for their centers' initiatives only
  (naming another is refused). `auth.ts` forwards the caller's token and API key
  to `GET /v1/session` (`SAICOMMONS_API_URL`, default production).
- `POST /submit` validates a JSON body with required `date` (the sender's local
  date, at most today in UTC+14) and nonnegative integer `count`, plus optional
  `user_id` (up to 128 characters) and `name` (up to 200) for attribution, and
  `initiative_id` (default `general`). The initiative must exist, not be archived,
  include the date. The date may be at most 14 days back, and an initiative
  stops taking entries 2 days after `end_date`; the API allows for UTC-12, the
  app applies the person's own today. With a `max_per_day`, a signed-in request
  (`Authorization`, checked with Sai Commons) is counted by account, and the insert
  requires that the person's total for that initiative and date stays within it;
  one claiming a `user_id` without it is refused; and for an anonymous request only
  that entry is checked. The app adds up the day's entries on the device before
  sending (`lib/dailyLimit.ts`, stored under `saimantrajapam:daily`). No IP
  address or device ID is stored.
  It records the approximate location Cloudflare attaches to the request (`request.cf`;
  no outside lookup), storing country codes as English names and coordinates
  rounded to one decimal (`geo.ts`),
  inserts a row, and returns the inserted record.
- `POST /account-cleanup` (`account.ts`) is called by Sai Commons over a service
  binding before it permanently deletes a user. It requires `x-account-cleanup-secret`
  matching `ACCOUNT_CLEANUP_SECRET` and clears `user_id` and `name` on
  that user's rows and `created_by` on their initiatives; counts and approximate
  locations remain in the totals.

The tables are `initiatives` and `chants` (`database/schema.sql`; `chants` has id, initiative_id, user_id, name, date,
country, city, latitude, longitude, count, created_at). Queries go through
Turso's HTTP pipeline API (`turso.ts`). Sai Commons handles sign-in, sessions,
and management directly; the Mantra Worker only checks who is calling (initiative
changes and `/admin/locations`) and has no sign-in or user-management routes. Attribution fields are not validated by the public Worker and are not
an authorization boundary. Raw backend errors are logged and replaced with
generic error responses.

CORS comes from `ALLOWED_ORIGINS` (`http.ts`): empty or `*` allows all origins;
otherwise entries are exact origins or support wildcard ports and one-level
wildcard subdomains.

## Web on Cloudflare
- Web install: `src/public/index.html` links `src/public/manifest.json` and `apple-touch-icon.png` (Home Screen icon); `saimantrajapam-192.png` and `saimantrajapam-512.png` are listed in the manifest.
`expo export -p web` from `src/` produces static files in `src/dist`.
`src/web/cloudflare.config.ts` serves them as the `saimantrajapam-web` Worker on
`saimantrajapam.s9veda.org/*` in zone `s9veda.org`, answering unknown paths with
`index.html`. The API Worker `saimantrajapam-api` runs separately on the custom
domain `saimantrajapam-api.s9veda.org`.

## Shared profile drawer
The app consumes a pinned tarball, `src/vendor/saicommons-drawer-0.1.3.tgz`,
from the sibling `saicommons` repository. Source changes belong in
`saicommons/packages/drawer/src`, never in `node_modules` or generated files.
Rebuild and sync the tarball, installed copy, and lockfile integrity as
described in `README.md` and `AGENTS.md`.

## Known limitations
- The API trusts submitted `user_id` and `name` fields for display attribution.
- `GET /daily?user_id=` is public, so anyone who knows a user ID can read that
  user's daily totals.
- Signed-out users' "Anonymous" breakdown is every anonymous submission, not
  only their own.
- The daily limit (`max_per_day`, none by default) applies to anonymous people only
  through the app's own record on the device, which clearing storage resets and a direct
  API request bypasses, so it deters rather than prevents. A count has no other limit, and
  there is no rate limit.

## Database read caching

`src/api/cache.ts` keeps the results of read queries in Cloudflare's cache (`cachedQuery`), so repeat requests do not reach Turso. Any write through `turso.ts` drops the entries at once in the data centre that made it; other data centres, and changes made outside the API (scripts, the Turso shell), show up when the entry expires (60 seconds). Use `cachedQuery` only for screens that read, never for a check ahead of a write. Cached keys are on `https://saimantrajapam-api.s9veda.org/__db-cache/`; change it in `cache.ts` if the API's domain changes.

## Offline

The last totals and daily history are kept on the device (`src/web/services/savedResponses.ts`) and shown when the API cannot be reached. Submitting needs a connection. The header says "Online" in green when the API answers and "Offline" in red when it does not (`src/web/lib/useOnline.ts`).
