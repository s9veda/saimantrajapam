# Requirements

Functional scope of Sai Mantra Japam: one Expo app for iOS, Android, and web, with a Cloudflare Workers API. Architecture is in `ARCHITECTURE.md`, UI rules in `DESIGN.md`.

1. **Dashboard** — the total japam count of each open initiative (never a combined one), user/anonymous status, and daily submit (date + count) via modal. Pull to refresh.
2. **Breakdown** — daily histogram and summary (total days, total chants, daily average), with a switch between the current user's (or anonymous) daily totals and all daily totals.
3. **Chant locations** — a tab for administrators and for editors of a center that has an initiative: a world map and list showing signed-in users and chant counts for each place, with totals, for all their initiatives or one. Administrators see every chant; a center editor only those of their centers' initiatives. Places come from the approximate location Cloudflare provides to the API, which refuses everyone else.
4. **Accounts** — email OTP sign-in/up through Sai Commons with one required center; anonymous submissions are allowed.
5. **Profile drawer** — shared Sai Commons drawer for login/register, logout, language selection, feedback, App Store review access (email+password, enabled when configured in Sai Commons and the app), and management screens for permitted users (centers, users, feedback).
   The drawer also links to the privacy policy and lets users delete their account; deletion keeps data for restoring, and permanent deletion by an administrator unlinks their chant counts, which stay in the totals without user ID, name, or IP address.
6. **Localization** — English, Spanish, Hindi, French, Italian, Russian, Telugu, and Tamil. System language is the default; the selection is saved locally. Web URLs do not include a locale prefix.
7. **Platforms** — iOS, Android, web (single-page app) from one codebase.
8. **Hosting** — web (`saimantrajapam.s9veda.org`) and API (`saimantrajapam-api.s9veda.org`) are served by Cloudflare Workers.

## Initiatives

The app supports several counts, called initiatives. Administrators and editors manage them from the profile drawer.

- Each entry counts toward one initiative. Entries that name none go to "General", which an administrator may close; app versions that predate initiatives then cannot submit.
- Dates are the person's own calendar dates. An entry can be dated up to 14 days back, and an initiative takes entries dated inside it for 2 days after it ends.
- When nothing is open, the dashboard says so and offers no submit button.
- An initiative may have a start date, an end date, a goal, and a maximum per person per day, counted by the entry's date. Signed-in people are counted by account; others by what their browser or app has recorded on the device (never sent), which clearing storage resets.
- Administrators manage all initiatives; editors manage those of the centers they edit.
- Everyone, signed in or not, can see them and add to any that is open.
- The dashboard shows a card for each open initiative. When one besides General is open, the submit dialog offers a choice.
- A person, signed in or not, can star one initiative as their default, kept on the device. The dialog starts on it; another picked for one entry does not replace it. Without a default it starts on General. The breakdown can be narrowed to one that has started.

Sai Commons owns sessions and OTPs. The chants API does not authenticate submitted attribution fields and must not expose raw backend errors to clients.
