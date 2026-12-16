/**
 * GeoMap geometry (#171, D-071): the tiles every stack draws for a tile map,
 * so Blade, React and Vue show the same grid. Livewire UI Components ports
 * these formulas to PHP, like `chartGeometry` (D-038).
 *
 * A tile map is equal squares on a grid, each a country (ISO 3166-1 alpha-2)
 * or a region (ISO 3166-2), coloured in five equal steps of the sequential
 * ramp (`--apui-chart-sequential-1…5`) between the smallest and the largest
 * value, as the heatmap does (D-064). A tile without a value is step 0, never
 * zero. The map is the picture beside a Table, which stays primary.
 *
 * Layouts: `GEO_WORLD_TILES` (every UN member state and common territories),
 * `GEO_US_TILES` (the 50 states and DC), the app's own tiles, or `rank`: the
 * data in value order in a square-ish grid, for regions without a layout.
 * The grid never mirrors in RTL: a map isn't a reading order.
 */
import { normalizeLocale } from '../i18n';
import {
  CHART_SCALE_STEPS,
  formatChartLabel,
  formatChartValue,
  type ChartNotation,
  type ChartScaleStep,
  type ChartTable,
} from './chart';

/** The built-in strings. Translate them through `strings`. */
export const GEO_MAP_STRINGS = {
  /** A tile's accessible name and tooltip: `{name}` and `{value}` are filled in. */
  tile: '{name}: {value}',
  /** Ends an interactive tile's name. */
  selectHint: 'Press Enter to filter by {dimension}.',
  /** The map's accessible name when its tiles aren't buttons. */
  map: '{title}, tile map',
  /** The scale's low end. */
  fewer: 'Fewer',
  /** The scale's high end. */
  more: 'More',
  /** The message over a grey map when there is no location data (G28). */
  unknown: 'No location data',
  /** The message over a grey map when the source only gives countries (G28). */
  unavailable: 'Region not available',
  /** A missing value, in the table. */
  missing: '—',
} as const;

/** Replacement strings, by name. */
export type GeoMapStrings = Partial<Record<keyof typeof GEO_MAP_STRINGS, string>>;

/** A tile in a layout: its code and its place, rows and columns from 0. */
export interface GeoTileInput {
  code: string;
  row: number;
  column: number;
  /** The tile's name, when `Intl.DisplayNames` can't give one (regions). */
  label?: string;
}

/** One value: a country or region code and its number. */
export interface GeoMapDatum {
  code: string;
  /** Anything that isn't a finite number is no value: the empty step. */
  value: unknown;
  /** The name, overriding the layout's and `Intl.DisplayNames`. */
  label?: string;
}

/** What the map shows: values, or a grey map with a message (G28). */
export type GeoMapState = 'ready' | 'unknown' | 'unavailable';

/** A built-in layout, or the data in value order (`rank`). */
export type GeoMapLayout = 'auto' | 'world' | 'us' | 'rank';

export interface GeoMapOptions {
  /** `auto` (the default) is `us` when every code is a US state, `world` for countries, else `rank`. */
  layout?: GeoMapLayout;
  /** The app's own tiles, for regions with a layout of their own. Given, `layout` is ignored. */
  tiles?: readonly GeoTileInput[];
  /**
   * The locale for names (`Intl.DisplayNames`) and for values (D-067,
   * `Intl.NumberFormat`). Laravel's `pt_BR` form is accepted. Unset, names
   * are the runtime's and values print in the built-in English form.
   */
  locale?: string;
  /** Names the map, in its accessible name and table. */
  title?: string;
  /** Makes the tiles with a value buttons that filter by this dimension, such as "Country" (D-069). */
  dimension?: string;
  /** Codes already filtered: their tiles are pressed. */
  selected?: readonly string[];
  state?: GeoMapState;
  prefix?: string;
  suffix?: string;
  notation?: ChartNotation;
  strings?: GeoMapStrings;
}

/** A tile as drawn. `row` and `column` count from 0. */
export interface GeoMapTile {
  code: string;
  /** What the tile shows: the country code, or a region code without its country. */
  short: string;
  row: number;
  column: number;
  /** The tile's name: from the data, the layout or `Intl.DisplayNames`. */
  name: string;
  /** The datum's position in `data`, or -1 when the tile has no datum. */
  index: number;
  /** The number, for `tile-select`, or null. */
  amount: number | null;
  /** The formatted value, or '' with none. */
  value: string;
  /** 1 to 5 on the ramp, or 0 for no value. */
  step: number;
  /** The tooltip's title and body, when the tile has a value. */
  title: string;
  body: string;
  /** The accessible name of an interactive tile. */
  label: string;
  /** A button that fires `tile-select`. */
  interactive: boolean;
  /** Pressed: already a filter. */
  selected: boolean;
  /** The one interactive tile in the tab order. */
  tabStop: boolean;
}

export interface GeoMapGeometry {
  columns: number;
  rows: number;
  tiles: GeoMapTile[];
  state: GeoMapState;
  /** The grey map's message, or null. */
  message: string | null;
  /** The grid's accessible name when it's an image. */
  label: string;
  /** Tiles are buttons (`dimension` set, and the map is ready). */
  interactive: boolean;
  dimension: string | null;
  /** The legend scale, low to high, or null on a grey map. */
  scale: { steps: ChartScaleStep[]; low: string; high: string } | null;
  /** The data, as a table: a row per datum, in the data's order. */
  table: ChartTable;
}

/** Parses a compact layout: `row:CODEcol CODEcol|row:…`. */
function parseTiles(source: string, names: Record<string, string> = {}): GeoTileInput[] {
  const tiles: GeoTileInput[] = [];
  for (const line of source.split('|')) {
    const [row, cells] = line.split(':') as [string, string];
    for (const cell of cells.trim().split(/\s+/)) {
      const match = /^([A-Z]{2}(?:-[A-Z]{1,3})?)(\d+)$/.exec(cell)!;
      const code = match[1]!;
      const tile: GeoTileInput = { code, row: Number(row), column: Number(match[2]) };
      if (names[code]) tile.label = names[code];
      tiles.push(tile);
    }
  }
  return tiles;
}

/**
 * The world: every UN member state plus common territories, roughly where
 * they are, one tile each. Small countries are as big as large ones.
 */
export const GEO_WORLD_TILES: readonly GeoTileInput[] = parseTiles(
  [
    '0:GL7',
    '1:CA1 IS9 FO11 NO13 SE14 FI15',
    '2:US1 IE10 GB11 DK13 EE16 RU18',
    '3:MX1 BS3 BM5 IM10 NL12 DE13 PL14 LT15 LV16',
    '4:GT0 BZ1 CU2 HT4 DO5 PR6 KN7 AG8 GG10 JE11 BE12 CZ13 SK14 BY15 UA16 KZ20 MN22',
    '5:SV0 HN1 KY2 JM3 DM8 FR11 LU12 AT13 HU14 RO15 MD16 UZ20 KG21 CN22 KP23 JP25',
    '6:NI1 CR2 AW4 CW5 LC8 BB9 PT10 ES11 CH12 LI13 SI14 RS15 BG16 GE18 TM20 TJ21 NP22 BT23 KR24',
    '7:PA2 GD7 VC8 GI10 AD11 MC12 IT13 HR14 BA15 TR17 AM18 AZ19 IR20 AF21 BD23 MO24 HK25 TW26',
    '8:CO3 VE4 GY5 SR6 TT7 SM12 VA13 ME14 XK15 MK16 CY17 SY18 IQ19 KW20 PK21 IN22 MM23 LA24 VN25 PH26',
    '9:EC2 PE3 BR4 MT13 AL15 GR16 LB17 JO18 SA19 BH20 QA21 TH24 KH25 GU26 FM28 MH29',
    '10:BO3 PY4 EH9 MA10 DZ11 TN12 LY13 EG14 IL16 PS17 YE19 AE20 OM21 MV22 LK23 MY24 BN25 PW26',
    '11:CL2 AR3 UY4 CV7 MR9 ML10 NE11 TD12 SD13 ER14 SG24 ID25 TL26 PG27 NR28 KI29',
    '12:GM8 SN9 BF10 NG11 CF12 SS13 ET14 DJ15 SB28 TV29',
    '13:GW8 GN9 CI10 GH11 CM12 UG13 KE14 SO15 AU26 NC27 VU28 FJ29',
    '14:SL8 LR9 TG10 BJ11 GQ12 RW13 TZ14 SC16 NZ27 TO28 WS29 PF30',
    '15:ST10 GA11 CG12 CD13 BI14 KM15 NU28 CK29',
    '16:AO12 ZM13 MW14 MZ15 MG16 MU17',
    '17:NA12 BW13 ZW14 SZ15 RE17',
    '18:ZA13 LS14',
  ].join('|'),
);

/** The US states' names, by ISO 3166-2 code: the `us` layout's tile names. Translate them through each datum's `label`. */
export const GEO_US_NAMES: Readonly<Record<string, string>> = {
  'US-AK': 'Alaska',
  'US-AL': 'Alabama',
  'US-AR': 'Arkansas',
  'US-AZ': 'Arizona',
  'US-CA': 'California',
  'US-CO': 'Colorado',
  'US-CT': 'Connecticut',
  'US-DC': 'District of Columbia',
  'US-DE': 'Delaware',
  'US-FL': 'Florida',
  'US-GA': 'Georgia',
  'US-HI': 'Hawaii',
  'US-IA': 'Iowa',
  'US-ID': 'Idaho',
  'US-IL': 'Illinois',
  'US-IN': 'Indiana',
  'US-KS': 'Kansas',
  'US-KY': 'Kentucky',
  'US-LA': 'Louisiana',
  'US-MA': 'Massachusetts',
  'US-MD': 'Maryland',
  'US-ME': 'Maine',
  'US-MI': 'Michigan',
  'US-MN': 'Minnesota',
  'US-MO': 'Missouri',
  'US-MS': 'Mississippi',
  'US-MT': 'Montana',
  'US-NC': 'North Carolina',
  'US-ND': 'North Dakota',
  'US-NE': 'Nebraska',
  'US-NH': 'New Hampshire',
  'US-NJ': 'New Jersey',
  'US-NM': 'New Mexico',
  'US-NV': 'Nevada',
  'US-NY': 'New York',
  'US-OH': 'Ohio',
  'US-OK': 'Oklahoma',
  'US-OR': 'Oregon',
  'US-PA': 'Pennsylvania',
  'US-RI': 'Rhode Island',
  'US-SC': 'South Carolina',
  'US-SD': 'South Dakota',
  'US-TN': 'Tennessee',
  'US-TX': 'Texas',
  'US-UT': 'Utah',
  'US-VA': 'Virginia',
  'US-VT': 'Vermont',
  'US-WA': 'Washington',
  'US-WI': 'Wisconsin',
  'US-WV': 'West Virginia',
  'US-WY': 'Wyoming',
};

/** The 50 states and DC, in the familiar tile-grid layout (ISO 3166-2 codes). */
export const GEO_US_TILES: readonly GeoTileInput[] = parseTiles(
  [
    '0:US-AK0 US-ME10',
    '1:US-WI5 US-VT9 US-NH10',
    '2:US-WA0 US-ID1 US-MT2 US-ND3 US-MN4 US-IL5 US-MI6 US-NY8 US-MA9',
    '3:US-OR0 US-NV1 US-WY2 US-SD3 US-IA4 US-IN5 US-OH6 US-PA7 US-NJ8 US-CT9 US-RI10',
    '4:US-CA0 US-UT1 US-CO2 US-NE3 US-MO4 US-KY5 US-WV6 US-VA7 US-MD8 US-DE9',
    '5:US-AZ1 US-NM2 US-KS3 US-AR4 US-TN5 US-NC6 US-SC7 US-DC8',
    '6:US-OK3 US-LA4 US-MS5 US-AL6 US-GA7',
    '7:US-HI0 US-TX3 US-FL8',
  ].join('|'),
  GEO_US_NAMES,
);

/** A country code (ISO 3166-1 alpha-2). */
export const GEO_COUNTRY_CODE = /^[A-Z]{2}$/;
/** A region code (ISO 3166-2). */
export const GEO_REGION_CODE = /^[A-Z]{2}-[A-Z0-9]{1,3}$/;

/** A code as the layouts write it: upper case, and UK as ISO's GB. */
const normalize = (code: unknown): string => {
  const upper = typeof code === 'string' ? code.trim().toUpperCase() : '';
  return upper === 'UK' ? 'GB' : upper;
};

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }
  return null;
}

/** A tile's short text: a country's code, or a region's code after its country. */
const shortOf = (code: string): string => (code.includes('-') ? code.split('-')[1]! : code);

/** A country's name in `locale`, or null when `Intl.DisplayNames` has none. */
function regionName(code: string, locale?: string): string | null {
  if (!GEO_COUNTRY_CODE.test(code)) return null;
  try {
    const tag = normalizeLocale(locale);
    const name = new Intl.DisplayNames(tag ? [tag] : undefined, { type: 'region' }).of(code);
    return name && name !== code ? name : null;
  } catch {
    return null;
  }
}

/** The layout `auto` picks for these codes. */
function autoLayout(codes: string[]): 'world' | 'us' | 'rank' {
  if (codes.length > 0 && codes.every((code) => code in GEO_US_NAMES)) return 'us';
  if (codes.every((code) => GEO_COUNTRY_CODE.test(code))) return 'world';
  return 'rank';
}

/** Everything a GeoMap draws for `data`. */
export function geoMapGeometry(data: unknown, options: GeoMapOptions = {}): GeoMapGeometry {
  const text = (key: keyof typeof GEO_MAP_STRINGS) =>
    options.strings?.[key] ?? GEO_MAP_STRINGS[key];
  const format = {
    prefix: options.prefix,
    suffix: options.suffix,
    notation: options.notation,
    locale: options.locale,
  };
  const state: GeoMapState =
    options.state === 'unknown' || options.state === 'unavailable' ? options.state : 'ready';

  // The data, keyed by code; the first entry for a code wins.
  const items: { code: string; amount: number | null; label?: string; index: number }[] = [];
  const byCode = new Map<string, (typeof items)[number]>();
  (Array.isArray(data) ? data : []).forEach((entry: unknown, index) => {
    if (typeof entry !== 'object' || entry === null) return;
    const datum = entry as Partial<GeoMapDatum>;
    const code = normalize(datum.code);
    if (code === '' || byCode.has(code)) return;
    const item = {
      code,
      amount: toNumber(datum.value),
      index,
      ...(typeof datum.label === 'string' && datum.label !== '' ? { label: datum.label } : {}),
    };
    items.push(item);
    byCode.set(code, item);
  });

  const requested = options.layout;
  const kind: 'world' | 'us' | 'rank' | readonly GeoTileInput[] = Array.isArray(options.tiles)
    ? options.tiles
    : requested === 'world' || requested === 'us' || requested === 'rank'
      ? requested
      : autoLayout(items.map((item) => item.code));
  let layout: readonly GeoTileInput[];
  if (kind === 'world') layout = GEO_WORLD_TILES;
  else if (kind === 'us') layout = GEO_US_TILES;
  else if (kind === 'rank') {
    // Largest first; no value last; ties keep the data's order.
    const ranked = [...items].sort(
      (a, b) =>
        (b.amount === null ? -Infinity : b.amount) - (a.amount === null ? -Infinity : a.amount) ||
        a.index - b.index,
    );
    const width = Math.max(1, Math.ceil(Math.sqrt(ranked.length)));
    layout = ranked.map((item, i) => ({
      code: item.code,
      row: Math.floor(i / width),
      column: i % width,
    }));
  } else {
    // The app's tiles: valid codes and places, the first for a code or a cell.
    const codes = new Set<string>();
    const cells = new Set<string>();
    layout = (kind as readonly GeoTileInput[]).flatMap((tile) => {
      const code = normalize(tile?.code);
      const row = tile?.row;
      const column = tile?.column;
      const cell = `${row},${column}`;
      if (
        code === '' ||
        !Number.isInteger(row) ||
        !Number.isInteger(column) ||
        row < 0 ||
        column < 0 ||
        codes.has(code) ||
        cells.has(cell)
      ) {
        return [];
      }
      codes.add(code);
      cells.add(cell);
      return [{ ...tile, code }];
    });
  }

  const ready = state === 'ready';
  // The scale spans only what's drawn: a code the layout lacks (still in the table) doesn't stretch it.
  const drawn = new Set(layout.map((tile) => tile.code));
  const amounts = ready
    ? items.flatMap((item) => (item.amount === null || !drawn.has(item.code) ? [] : [item.amount]))
    : [];
  let min = amounts.length ? amounts[0]! : 0;
  let max = min;
  for (const amount of amounts) {
    min = Math.min(min, amount);
    max = Math.max(max, amount);
  }
  // As the heatmap: five equal steps; equal values all sit in the middle step.
  const stepOf = (value: number | null): number => {
    if (value === null || !ready) return 0;
    if (max === min) return Math.ceil(CHART_SCALE_STEPS / 2);
    // Halved only when the span overflows (±1e308): halving a subnormal span
    // (Number.MIN_VALUE) would round it to zero.
    const span = max - min;
    const share = Number.isFinite(span)
      ? (value - min) / span
      : (value / 2 - min / 2) / (max / 2 - min / 2);
    return Math.min(CHART_SCALE_STEPS, Math.floor(share * CHART_SCALE_STEPS) + 1);
  };

  const dimension =
    typeof options.dimension === 'string' && options.dimension !== '' ? options.dimension : null;
  const interactive = dimension !== null && ready;
  const selected = new Set((options.selected ?? []).map(normalize));

  let columns = 0;
  let rows = 0;
  const tiles: GeoMapTile[] = layout.map((tile) => {
    columns = Math.max(columns, tile.column + 1);
    rows = Math.max(rows, tile.row + 1);
    const item = byCode.get(tile.code);
    const amount = ready ? (item?.amount ?? null) : null;
    const name = item?.label ?? tile.label ?? regionName(tile.code, options.locale) ?? tile.code;
    const value = amount === null ? '' : formatChartValue(amount, format);
    const said = amount === null ? '' : formatChartLabel(text('tile'), { name, value });
    const live = interactive && amount !== null;
    return {
      code: tile.code,
      short: shortOf(tile.code),
      row: tile.row,
      column: tile.column,
      name,
      index: item?.index ?? -1,
      amount,
      value,
      step: stepOf(amount),
      title: amount === null ? '' : name,
      body: value,
      label: live
        ? `${said}. ${formatChartLabel(text('selectHint'), { dimension: dimension! })}`
        : said,
      interactive: live,
      selected: live && selected.has(tile.code),
      tabStop: false,
    };
  });

  // One tab stop: the first pressed tile, else the first in reading order.
  const reading = tiles
    .filter((tile) => tile.interactive)
    .sort((a, b) => a.row - b.row || a.column - b.column);
  const stop = reading.find((tile) => tile.selected) ?? reading[0];
  if (stop) stop.tabStop = true;

  // A point `t` of the way from min to max, without overflowing `max - min`.
  const at = (t: number): number => min * (1 - t) + max * t;
  const title = options.title ?? '';
  return {
    columns,
    rows,
    tiles,
    state,
    message: ready ? null : text(state),
    label: ready ? formatChartLabel(text('map'), { title }) : `${title}: ${text(state)}`,
    interactive,
    dimension,
    scale: ready
      ? {
          steps: Array.from({ length: CHART_SCALE_STEPS }, (_, i) => {
            const shown = amounts.length > 0 && (max > min || i + 1 === stepOf(min));
            return {
              step: i + 1,
              from: shown ? formatChartValue(at(i / CHART_SCALE_STEPS), format) : '',
              to: shown ? formatChartValue(at((i + 1) / CHART_SCALE_STEPS), format) : '',
            };
          }),
          low: text('fewer'),
          high: text('more'),
        }
      : null,
    table: {
      columns: ['', title],
      rows: items.map((item) => {
        const tile = layout.find((each) => each.code === item.code);
        return {
          label: item.label ?? tile?.label ?? regionName(item.code, options.locale) ?? item.code,
          cells: [
            !ready || item.amount === null
              ? text('missing')
              : formatChartValue(item.amount, format),
          ],
        };
      }),
    },
  };
}
