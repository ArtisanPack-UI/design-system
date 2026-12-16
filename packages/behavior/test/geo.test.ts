/**
 * GeoMap geometry (#171, D-071): the layouts, the ramp steps, names, the one
 * tab stop, the grey states and the table.
 */
import { geoMapNeighbor } from '../src/data/geo-map';
import { formatNumber } from '../src/data/number';
import {
  GEO_COUNTRY_CODE,
  GEO_MAP_STRINGS,
  GEO_REGION_CODE,
  GEO_US_TILES,
  GEO_WORLD_TILES,
  geoMapGeometry,
  type GeoTileInput,
} from '../src/data/geo';

const cells = (tiles: readonly GeoTileInput[]) => tiles.map((t) => `${t.row},${t.column}`);

describe.each([
  ['world', GEO_WORLD_TILES, GEO_COUNTRY_CODE],
  ['US', GEO_US_TILES, GEO_REGION_CODE],
] as const)('the %s layout', (_, tiles, pattern) => {
  it('has unique codes in valid form', () => {
    const codes = tiles.map((t) => t.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) expect(code).toMatch(pattern);
  });

  it('puts no two tiles on one cell', () => {
    expect(new Set(cells(tiles)).size).toBe(tiles.length);
  });

  it('places every tile at a whole, non-negative row and column', () => {
    for (const tile of tiles) {
      expect(Number.isInteger(tile.row) && tile.row >= 0).toBe(true);
      expect(Number.isInteger(tile.column) && tile.column >= 0).toBe(true);
    }
  });
});

describe('GEO_WORLD_TILES', () => {
  it('covers every UN member state and the common territories', () => {
    const codes = new Set(GEO_WORLD_TILES.map((t) => t.code));
    // 193 member states plus VA, PS, TW, HK, MO, XK, PR, GL, EH and others.
    expect(codes.size).toBeGreaterThanOrEqual(193 + 9);
    for (const code of ['US', 'DE', 'CN', 'BR', 'ZA', 'AU', 'NZ', 'TW', 'HK', 'PR', 'PS', 'XK']) {
      expect(codes.has(code)).toBe(true);
    }
  });

  it('names every tile through Intl.DisplayNames', () => {
    const names = new Intl.DisplayNames(['en'], { type: 'region' });
    for (const tile of GEO_WORLD_TILES) expect(names.of(tile.code)).not.toBe(tile.code);
  });

  it('is roughly geographic: north above south, west before east', () => {
    const at = (code: string) => GEO_WORLD_TILES.find((t) => t.code === code)!;
    expect(at('NO').row).toBeLessThan(at('IT').row);
    expect(at('IT').row).toBeLessThan(at('ZA').row);
    expect(at('US').column).toBeLessThan(at('FR').column);
    expect(at('FR').column).toBeLessThan(at('DE').column);
    expect(at('DE').column).toBeLessThan(at('CN').column);
    expect(at('CN').column).toBeLessThan(at('JP').column);
  });
});

describe('GEO_US_TILES', () => {
  it('has the 50 states and DC, with names', () => {
    expect(GEO_US_TILES).toHaveLength(51);
    for (const tile of GEO_US_TILES) expect(tile.label).toBeTruthy();
  });
});

const visitors = [
  { code: 'US', value: 8240 },
  { code: 'DE', value: 2592 },
  { code: 'GB', value: 1893 },
  { code: 'CA', value: 1509 },
  { code: 'FR', value: 864 },
];

describe('geoMapGeometry', () => {
  it('draws the world for country codes, sized to the layout', () => {
    const geometry = geoMapGeometry(visitors, { title: 'Visitors', locale: 'en' });
    expect(geometry.tiles).toHaveLength(GEO_WORLD_TILES.length);
    expect(geometry.columns).toBe(Math.max(...GEO_WORLD_TILES.map((t) => t.column)) + 1);
    expect(geometry.rows).toBe(Math.max(...GEO_WORLD_TILES.map((t) => t.row)) + 1);
    expect(geometry.label).toBe('Visitors, tile map');
    expect(geometry.interactive).toBe(false);
  });

  it('steps values on the ramp as the heatmap does, and tiles without one are 0', () => {
    const geometry = geoMapGeometry(visitors, { locale: 'en' });
    const step = (code: string) => geometry.tiles.find((t) => t.code === code)!.step;
    expect(step('US')).toBe(5);
    expect(step('FR')).toBe(1);
    expect(step('DE')).toBe(2);
    expect(step('JP')).toBe(0);
    const scale = geometry.scale!;
    expect(scale.steps.map((s) => s.step)).toEqual([1, 2, 3, 4, 5]);
    expect(scale.steps[0]!.from).toBe('864');
    expect(scale.steps[4]!.to).toBe('8,240');
    expect([scale.low, scale.high]).toEqual(['Fewer', 'More']);
  });

  it('puts equal values in the middle step', () => {
    const geometry = geoMapGeometry([
      { code: 'US', value: 3 },
      { code: 'FR', value: 3 },
    ]);
    expect(geometry.tiles.filter((t) => t.step > 0).map((t) => t.step)).toEqual([3, 3]);
  });

  it('names tiles in the locale, and lets the data override', () => {
    const de = geoMapGeometry([{ code: 'DE', value: 1 }], { locale: 'de' });
    expect(de.tiles.find((t) => t.code === 'DE')!.name).toBe('Deutschland');
    const own = geoMapGeometry([{ code: 'DE', value: 1, label: 'Germany (all)' }]);
    expect(own.tiles.find((t) => t.code === 'DE')!.name).toBe('Germany (all)');
  });

  it('formats values with prefix, suffix and notation, and fills the tooltip', () => {
    const geometry = geoMapGeometry([{ code: 'US', value: 12500 }], {
      prefix: '$',
      notation: 'compact',
      locale: 'en',
    });
    const us = geometry.tiles.find((t) => t.code === 'US')!;
    // With a locale, values are Intl's (D-067): English compact is `12.5K`.
    expect(us.value).toBe('$12.5K');
    expect([us.title, us.body]).toEqual(['United States', '$12.5K']);
    expect(us.label).toBe('United States: $12.5K');
    const plain = geoMapGeometry([{ code: 'US', value: 12500 }], {
      prefix: '$',
      notation: 'compact',
    });
    expect(plain.tiles.find((t) => t.code === 'US')!.value).toBe('$12.5k');
  });

  it('prints values in the locale, as formatNumber does (CHART-4, D-067)', () => {
    const de = geoMapGeometry([{ code: 'DE', value: 1234.5 }], { locale: 'de' });
    const tile = de.tiles.find((t) => t.code === 'DE')!;
    expect(tile.value).toBe('1.234,5');
    expect(tile.value).toBe(formatNumber(1234.5, { locale: 'de', notation: 'standard' }));
    expect(de.table.rows[0]!.cells).toContain('1.234,5');
    const laravel = geoMapGeometry([{ code: 'DE', value: 1234.5 }], { locale: 'pt_BR' });
    const br = laravel.tiles.find((t) => t.code === 'DE')!;
    expect([br.name, br.value]).toEqual(['Alemanha', '1.234,5']);
    const none = geoMapGeometry([{ code: 'DE', value: 1234.5 }]);
    expect(none.tiles.find((t) => t.code === 'DE')!.value).toBe('1,234.5');
  });

  it('ignores codes in any case, duplicates after the first, and values that are not numbers', () => {
    const geometry = geoMapGeometry([
      { code: ' us ', value: '10' },
      { code: 'US', value: 99 },
      { code: 'FR', value: 'n/a' },
      null,
      { value: 3 },
    ]);
    expect(geometry.tiles.find((t) => t.code === 'US')!.amount).toBe(10);
    expect(geometry.tiles.find((t) => t.code === 'FR')!).toMatchObject({ amount: null, step: 0 });
    expect(geometry.table.rows.map((r) => r.cells[0])).toEqual(['10', '—']);
  });

  it('picks the US layout for US state codes', () => {
    const geometry = geoMapGeometry([
      { code: 'US-CA', value: 40 },
      { code: 'US-TX', value: 30 },
    ]);
    expect(geometry.tiles).toHaveLength(51);
    const ca = geometry.tiles.find((t) => t.code === 'US-CA')!;
    expect(ca).toMatchObject({ short: 'CA', name: 'California', step: 5 });
  });

  it('lays out other regions in rank order in a square-ish grid', () => {
    const geometry = geoMapGeometry([
      { code: 'DE-BY', value: 5, label: 'Bavaria' },
      { code: 'DE-BE', value: 50, label: 'Berlin' },
      { code: 'DE-HH', value: 20, label: 'Hamburg' },
      { code: 'DE-NW', value: null, label: 'North Rhine-Westphalia' },
      { code: 'DE-HE', value: 20, label: 'Hesse' },
    ]);
    expect(geometry.columns).toBe(3);
    expect(geometry.rows).toBe(2);
    expect(geometry.tiles.map((t) => `${t.code}@${t.row},${t.column}`)).toEqual([
      'DE-BE@0,0',
      'DE-HH@0,1',
      'DE-HE@0,2',
      'DE-BY@1,0',
      'DE-NW@1,1',
    ]);
    expect(geometry.tiles[0]!.short).toBe('BE');
  });

  it("takes the app's own tiles, dropping invalid places and repeats", () => {
    const geometry = geoMapGeometry([{ code: 'FR-IDF', value: 3 }], {
      layout: 'world',
      tiles: [
        { code: 'FR-IDF', row: 0, column: 1, label: 'Île-de-France' },
        { code: 'FR-IDF', row: 1, column: 1 },
        { code: 'FR-BRE', row: 0, column: 1 },
        { code: 'FR-NOR', row: -1, column: 0 },
        { code: 'FR-ARA', row: 1, column: 0.5 },
        { code: 'FR-OCC', row: 2, column: 0 },
      ],
    });
    expect(geometry.tiles.map((t) => t.code)).toEqual(['FR-IDF', 'FR-OCC']);
    expect(geometry.tiles[0]!.name).toBe('Île-de-France');
    expect([geometry.columns, geometry.rows]).toEqual([2, 3]);
  });

  it('makes tiles with a value buttons with one tab stop when dimension is set (D-069)', () => {
    const geometry = geoMapGeometry(visitors, { dimension: 'Country', locale: 'en' });
    expect(geometry.interactive).toBe(true);
    const buttons = geometry.tiles.filter((t) => t.interactive);
    expect(buttons.map((t) => t.code).sort()).toEqual(['CA', 'DE', 'FR', 'GB', 'US']);
    // CA is first in reading order (row 1).
    expect(geometry.tiles.filter((t) => t.tabStop).map((t) => t.code)).toEqual(['CA']);
    expect(buttons.find((t) => t.code === 'US')!.label).toBe(
      'United States: 8,240. Press Enter to filter by Country.',
    );
    expect(geometry.tiles.find((t) => t.code === 'JP')!.interactive).toBe(false);
  });

  it('presses the selected tiles and makes the first the tab stop', () => {
    const geometry = geoMapGeometry(visitors, { dimension: 'Country', selected: ['de'] });
    const de = geometry.tiles.find((t) => t.code === 'DE')!;
    expect(de).toMatchObject({ selected: true, tabStop: true });
    expect(geometry.tiles.filter((t) => t.tabStop)).toHaveLength(1);
  });

  it.each(['unknown', 'unavailable'] as const)('greys the whole map when %s (G28)', (state) => {
    const geometry = geoMapGeometry(visitors, { state, dimension: 'Country', title: 'Location' });
    expect(geometry.tiles.every((t) => t.step === 0 && !t.interactive)).toBe(true);
    expect(geometry.interactive).toBe(false);
    expect(geometry.scale).toBeNull();
    expect(geometry.message).toBe(GEO_MAP_STRINGS[state]);
    expect(geometry.label).toBe(`Location: ${GEO_MAP_STRINGS[state]}`);
    expect(geometry.table.rows.every((row) => row.cells[0] === '—')).toBe(true);
  });

  it('translates every string', () => {
    const geometry = geoMapGeometry([{ code: 'US', value: 2 }], {
      title: 'Besucher',
      dimension: 'Land',
      locale: 'de',
      strings: {
        tile: '{name} – {value}',
        selectHint: 'Eingabe filtert nach {dimension}.',
        fewer: 'Weniger',
        more: 'Mehr',
      },
    });
    const us = geometry.tiles.find((t) => t.code === 'US')!;
    expect(us.label).toBe('Vereinigte Staaten – 2. Eingabe filtert nach Land.');
    expect([geometry.scale!.low, geometry.scale!.high]).toEqual(['Weniger', 'Mehr']);
    expect(
      geoMapGeometry([], { state: 'unknown', strings: { unknown: 'Keine Standortdaten' } }).message,
    ).toBe('Keine Standortdaten');
  });

  it('lists the data as a table, in its own order', () => {
    const geometry = geoMapGeometry(visitors, { title: 'Visitors', locale: 'en' });
    expect(geometry.table.columns).toEqual(['', 'Visitors']);
    expect(geometry.table.rows[0]).toEqual({ label: 'United States', cells: ['8,240'] });
    expect(geometry.table.rows).toHaveLength(5);
  });

  it('copes with no data', () => {
    const geometry = geoMapGeometry(undefined);
    expect(geometry.tiles).toHaveLength(GEO_WORLD_TILES.length);
    expect(geometry.scale!.steps.every((s) => s.from === '' && s.to === '')).toBe(true);
    expect(geometry.tiles.some((t) => t.tabStop)).toBe(false);
  });
});

describe('geoMapNeighbor', () => {
  const tiles = [
    { id: 'a', row: 0, column: 0 },
    { id: 'b', row: 0, column: 3 },
    { id: 'c', row: 2, column: 1 },
    { id: 'd', row: 3, column: 0 },
  ];
  const go = (from: { row: number; column: number }, key: string) =>
    geoMapNeighbor(tiles, from, key)?.id ?? null;

  it('moves along the line first, to the nearest', () => {
    expect(go({ row: 0, column: 0 }, 'ArrowRight')).toBe('b');
    expect(go({ row: 0, column: 0 }, 'ArrowDown')).toBe('d');
  });

  it('crosses over to the closest tile when nothing is on the line', () => {
    expect(go({ row: 0, column: 3 }, 'ArrowDown')).toBe('c');
    expect(go({ row: 2, column: 1 }, 'ArrowUp')).toBe('a');
  });

  it('stops at the edge, and Home and End go to the reading-order ends', () => {
    expect(go({ row: 0, column: 0 }, 'ArrowLeft')).toBeNull();
    expect(go({ row: 2, column: 1 }, 'Home')).toBe('a');
    expect(go({ row: 0, column: 0 }, 'End')).toBe('d');
    expect(go({ row: 0, column: 0 }, 'Tab')).toBeNull();
  });
});

describe('review fixes (#171)', () => {
  it('reads UK as GB, and scales only from the tiles drawn', () => {
    const geometry = geoMapGeometry([
      { code: 'US', value: 100 },
      { code: 'uk', value: 50 },
      { code: 'ZZ', value: 1_000_000 },
    ]);
    const tile = (code: string) => geometry.tiles.find((each) => each.code === code)!;
    expect(tile('GB').step).toBe(1);
    expect(tile('US').step).toBe(5);
  });

  it('steps and scales the largest finite extremes without overflowing', () => {
    const geometry = geoMapGeometry([
      { code: 'US', value: -1e308 },
      { code: 'FR', value: 1e308 },
    ]);
    const tile = (code: string) => geometry.tiles.find((each) => each.code === code)!;
    expect(tile('US').step).toBe(1);
    expect(tile('FR').step).toBe(5);
    for (const step of geometry.scale!.steps) {
      expect(step.from).not.toMatch(/∞|NaN/);
      expect(step.to).not.toMatch(/∞|NaN/);
    }
  });

  it('steps a subnormal range from its ends', () => {
    const geometry = geoMapGeometry([
      { code: 'US', value: 0 },
      { code: 'FR', value: Number.MIN_VALUE },
    ]);
    const tile = (code: string) => geometry.tiles.find((each) => each.code === code)!;
    expect(tile('US').step).toBe(1);
    expect(tile('FR').step).toBe(5);
  });
});
