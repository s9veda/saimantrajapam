# Design

UI rules for the app. Feature scope is in `REQUIREMENTS.md`; code layout is in `ARCHITECTURE.md`.

## Brand and copy

- Store and device name: "Sai Mantra Japam". In-app header title: "Sai Mantra Japam", beside the app icon in Inter ExtraBold 18.
- Say "chant count" for what people submit.
- Interface text is translated into all 8 locales. Error messages returned by the API are shown as sent, in English.

## Color and type

- Light, dark and system appearance, chosen with the header toggle left of the profile button and saved per app. Tokens in `src/web/lib/theme.ts` are the light values: primary `#FF828B` (header, titles, active tab, actions, totals), primaryDeep `#E5626C` (header buttons), ink `#241C1D` (text, selected map marker), muted `#7D7274`, line `#F0E2E3`, primaryTint `#FFE3E5` (chart tracks), error `#A64237`, white surfaces.
- Dark values are derived by the drawer: write styles with `themed()` and wrap inline and gradient colors in `fg()`, `bg()` or `line()`. Filled primary areas that must stay `#FF828B` in dark mode (header, chosen filter, chart bars) are set inline, outside `themed()`. The shared profile drawer takes the same colors through its `theme` prop.
- Inter in four weights (400, 600, 700, 800), loaded in `app/_layout.tsx`.

## Layout

- Primary-colored header with the app icon (connection dot on its corner), title, theme toggle and the shared profile button.
- Bottom tabs: Dashboard and Breakdown.
- Portrait, on phones and tablets. The dashboard column is at most 720 wide.
- Content sits in cards (`components/Card.tsx`): 14 radius, line border, soft shadow.
- Administrators reach Chant locations from the profile drawer; its row matches the drawer's other options. Markers are sized by chant count, and the chosen one turns ink.
- Dashboard order: photo, worldwide total, who is submitting, submit button.

## Controls

- `components/Button.tsx`: primary is filled with the primary color and white text; outline has a primary border and text. A loading button is disabled and shows "Loading…".
- Pull down to refresh data. A failed load shows a translated message; the dashboard also offers Retry.

## Dialogs and input

- Dialogs (`components/Modal.tsx`) are centered, at most 520 wide, and close with the × button, a tap outside, or the system back action.
- Dates are picked with year, month and day steppers. Dates before 2000 or after today cannot be chosen.
- Counts are whole numbers, zero or more.
- Icon-only controls need a translated accessibility label.
