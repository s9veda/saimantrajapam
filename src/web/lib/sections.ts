/** The main sections, listed by the bottom tabs and by the left navigation. */
export const SECTIONS = [
  { path: '/', label: 'tabs.dashboard', icon: 'home-outline' },
  { path: '/breakdown', label: 'tabs.breakdown', icon: 'bar-chart-outline' },
  // Only some people see this one (`canSeeLocations`).
  { path: '/locations', label: 'adminMap.title', icon: 'map-outline' },
] as const;

export const SECTION_PATHS: readonly string[] = SECTIONS.map((section) => section.path);
