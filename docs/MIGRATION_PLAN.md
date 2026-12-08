# Migration plan (sainamjapa → this repo)

Done: app screens, i18n, Sai Commons profile drawer, chants API Worker, web SSR on Workers. The repo is laid out like saicommons (`src/api`, `src/web`, `src/ios`, `src/android`). The chants API uses Turso instead of Supabase; authentication remains in Sai Commons.

Remaining:
1. Create the Turso database and apply `database/schema.sql`. Create the Cloudflare Workers, configure the Sai Commons API and matching app client key, and point `EXPO_PUBLIC_API_BASE_URL` at the Mantra API. Follow the rollout order in the README.
2. Test the chants API against real Turso and sign-in against the Sai Commons API.
3. Replace placeholders (bundle IDs, EAS project, API domain) if they are still temporary.
4. Run EAS builds from `src/`; supply review credentials in App Store Connect notes.
5. Cut over DNS from the old Netlify site; leave `sainamjapa` untouched until the new app is live, then retire it.
6. Optional: real map (Leaflet on web / react-native-maps).
