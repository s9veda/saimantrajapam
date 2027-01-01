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

- Primary-colored header with the app icon ("online" in green or "offline" in red on a small white label at its bottom right), title, theme toggle and the shared profile button.
- Bottom tabs: Dashboard and Breakdown.
- Portrait, on phones and tablets. The dashboard column is at most 720 wide.
- Content sits in cards (`components/Card.tsx`): 14 radius, line border, soft shadow.
- Chant locations is a third tab (and left-navigation item) for those who may see it, with initiative chips above the totals when there is more than one. Markers are sized by chant count, and the chosen one turns ink.
- Administrators and editors reach Manage initiatives from the profile drawer. It is laid out like the drawer's Manage centers screen: a full page with a back arrow and title, a round + button (under a colored header with the count in the apps), a search box, and one row per initiative with its status, total (and goal), dates, and center. Escape leaves the page on web, once any dialog is closed. The pencil edits; the bin, shown when there are no entries, asks before deleting.
- Dashboard order: photo, open initiatives, who is submitting, submit button. There is no combined total.
- With more than one open, each card has a star that sets or clears the person's default. Pressing the card picks it for the next entry only.
- Each open initiative has a card. A single one shows its total large and centered. Each shows its total, a progress bar when it has a goal, and the days left when it ends. The chosen one has a primary border.
- Initiative choices are wrapping chips, in the submit dialog and above the breakdown.
- When nothing is open, a line saying so replaces the submitter and submit button.

## Controls

- `components/Button.tsx`: primary is filled with the primary color and white text; outline has a primary border and text. A loading button is disabled and shows "Loading…".
- Pull down to refresh data. A failed load shows a translated message; the dashboard also offers Retry.

## Dialogs and input

- Dialogs (`components/Modal.tsx`) are centered, at most 520 wide, and close with the × button, a tap outside, or the system back action.
- Dates are picked from a month calendar (`CalendarPicker.tsx`): tapping a day chooses it, pressing the month's name offers months and years, and Today jumps to today. Days that cannot be chosen are faded: for an entry, after today or more than 14 days back; except initiative dates, which are optional, can be cleared, and may be up to 2100.
- Counts are whole numbers, zero or more.
- Icon-only controls need a translated accessibility label.
