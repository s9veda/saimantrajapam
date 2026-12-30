# Requirements

Functional scope of Sai Mantra Japam: one Expo app for iOS, Android, and web, with a Cloudflare Workers API. Architecture is in `ARCHITECTURE.md`, UI rules in `DESIGN.md`.

1. **Dashboard** — worldwide total japam count, user/anonymous status, and daily submit (date + count) via modal. Pull to refresh.
2. **Breakdown** — daily histogram and summary (total days, total chants, daily average), with a switch between the current user's (or anonymous) daily totals and all daily totals.
3. **Chant locations** — administrators have this in the profile drawer: a world map and list showing signed-in users and chant counts for each place, with totals. Places come from the approximate location Cloudflare provides to the API, which refuses everyone else.
4. **Accounts** — email OTP sign-in/up through Sai Commons with one required center; anonymous submissions are allowed.
5. **Profile drawer** — shared Sai Commons drawer for login/register, logout, language selection, feedback, App Store review access (email+password, enabled when configured in Sai Commons and the app), and management screens for permitted users (centers, users, feedback).
   The drawer also links to the privacy policy and lets users delete their account; deletion keeps data for restoring, and permanent deletion by an administrator unlinks their chant counts, which stay in the totals without user ID, name, or IP address.
6. **Localization** — English, Spanish, Hindi, French, Italian, Russian, Telugu, and Tamil. System language is the default; the selection is saved locally. Web URLs do not include a locale prefix.
7. **Platforms** — iOS, Android, web (single-page app) from one codebase.
8. **Hosting** — web (`saimantrajapam.s9veda.org`) and API (`saimantrajapam-api.s9veda.org`) are served by Cloudflare Workers.

Sai Commons owns sessions and OTPs. The chants API does not authenticate submitted attribution fields and must not expose raw backend errors to clients.
