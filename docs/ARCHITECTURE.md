# Architecture

```
Browser / iOS / Android ──► Expo app (src/, screens in src/web)
   web: Cloudflare Worker "saimantrajapam-web" (src/web/wrangler.jsonc, SSR via expo-server)
   ├─► Sai Commons API ─► Sai Commons Turso, Brevo (registration and OTP)
   └─► Mantra API Worker ─► Mantra Turso (chants)
```

Native projects are generated into `src/ios` and `src/android` (`npx expo prebuild` from `src/`).

## App (`src/web`)
- `app/` Expo Router (`root` is `web/app` in `src/app.json`): `_layout.tsx` (providers), `(tabs)/` dashboard, breakdown, map.
- `context/` `AuthContext` (Sai Commons session), `AppContext` (aggregates, submit).
- `services/api.ts` typed public chants client; base URL from `EXPO_PUBLIC_API_BASE_URL`.
- `i18n/` en/es/hi translations and `useTranslation()`.
- `components/ProfileDrawer.tsx`, `AppHeader.tsx` plus shared UI.

## API (`src/api`)
Endpoints: `GET /aggregate`, `GET /daily?user_id=` or `?anonymous=true` (daily totals for one user, or for anonymous submissions) and `POST /submit`. The only table is `chants`
(`database/schema.sql`). Sai Commons handles sign-in and sessions directly; the
Mantra Worker has no auth or user-management routes. Submit accepts an optional
Sai Commons `user_id` and display name for attribution. Those fields are not
validated by the public Worker and are not an authorization boundary.
Queries go through Turso's HTTP pipeline API (`turso.ts`).

## Web on Cloudflare
`expo export -p web` from `src/` → `src/dist/client` (static assets) + `src/dist/server` (SSR render, routes manifest).
`src/cloudflare/server.mjs` wires `createRequestHandler({build:'./server'})`; `src/web/wrangler.jsonc` uploads server files
as CommonJS (`.js`) / Text (`.json`) modules because the adapter loads them with dynamic `import()`, and routes `saimantrajapam.s9veda.org/*` and `app.s9veda.org/*` (zone `s9veda.org`) to the `saimantrajapam-web` Worker. Both web (`saimantrajapam-web`) and API (`saimantrajapam-api`) run on Cloudflare Workers.

## Known limitations
- SSR always renders English; the chosen locale applies after hydration.
