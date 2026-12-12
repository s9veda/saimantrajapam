# Requirements

Functional scope is inherited from `sainamjapa` (Netlify + Supabase web app and mobile app), delivered as one Expo app.

1. **Dashboard** — worldwide total japam count, daily submit (date + count) via modal.
2. **Breakdown** — aggregates by period/histogram.
3. **Map/locations** — list of contributing locations (geo from IP on the API).
4. **Accounts** — email OTP sign-in/up through Sai Commons; anonymous submissions are allowed.
5. **Profile drawer** — login/logout, language selection, App Store review access (email+password, enabled when configured in Sai Commons and the app).
6. **Localization** — English, Spanish, Hindi; web URLs `/en|/es|/hi/...` still work.
7. **Platforms** — iOS, Android, web (SSR) from one codebase.
8. **Hosting** — both web (`saimantrajapam.s9veda.org` / `app.s9veda.org`) and API (`saimantrajapam-api.s9veda.org`) are served by Cloudflare Workers.

Sai Commons owns sessions and OTPs. The chants API does not authenticate submitted attribution fields and must not expose raw backend errors to clients.
