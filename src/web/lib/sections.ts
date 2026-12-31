/** The main sections, listed by the bottom tabs and by the left navigation. */
export const SECTIONS = [
  { path: '/', label: 'tabs.dashboard', icon: 'home-outline' },
  { path: '/breakdown', label: 'tabs.breakdown', icon: 'bar-chart-outline' },
] as const;

export const SECTION_PATHS: readonly string[] = SECTIONS.map((section) => section.path);
