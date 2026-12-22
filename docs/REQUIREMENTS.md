# Requirements

Functional scope is inherited from `sainamjapa` (Netlify + Supabase web app and mobile app), delivered as one Expo app.

1. **Dashboard** — worldwide total japam count, user/anonymous status, and daily submit (date + count) via modal. Pull to refresh.
2. **Breakdown** — daily histogram and summary (total days, total chants, daily average), with a switch between the current user's/ anonymous daily totals and all daily totals.
3. **Map/locations** — location summary list with coordinates and chant totals from IP geolocation on the API. The map tab is hidden and opens only on web with `?map=1`.
4. **Accounts** — email OTP sign-in/up through Sai Commons with one required center; anonymous submissions are allowed.
5. **Profile drawer** — shared Sai Commons drawer for login/register, logout, language selection, feedback, App Store review access (email+password, enabled when configured in Sai Commons and the app), and management screens for permitted users (centers, users, feedback).
6. **Localization** — English, Spanish, Hindi, French, Italian, Russian, Telugu, and Tamil. System language is the default; the selection is saved locally. Web URLs do not include a locale prefix.
7. **Platforms** — iOS, Android, web (SSR) from one codebase.
8. **Hosting** — web (`saimantrajapam.s9veda.org`) and API (`saimantrajapam-api.s9veda.org`, plus the legacy `app.s9veda.org/api/*` route) are served by Cloudflare Workers.

Sai Commons owns sessions and OTPs. The chants API does not authenticate submitted attribution fields and must not expose raw backend errors to clients.
