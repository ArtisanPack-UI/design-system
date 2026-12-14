/** What the FilterChip fixtures (React, Vue) share with the Alpine tests. */
export const FILTER_CHIP_IDS = {
  trigger: 'c-trigger',
  positioner: 'c-positioner',
  content: 'c-content',
};

export interface FilterChipMountOptions {
  values: string[];
  disabled?: boolean;
  size?: 'sm' | 'md';
  active?: boolean;
}

export interface FilterChipFixtureApi {
  mount(options: FilterChipMountOptions): void;
  events: [string, unknown][];
}

export function installFilterChip(api: Omit<FilterChipFixtureApi, 'events'>): FilterChipFixtureApi {
  const fixture: FilterChipFixtureApi = { ...api, events: [] };
  (window as unknown as { filterChipFixture: FilterChipFixtureApi }).filterChipFixture = fixture;
  return fixture;
}
