/**
 * Reference markup for Chart and FunnelChart (#63, #164 to #168): what a
 * stack renders from `chartGeometry` and `funnelGeometry`, the parts and
 * attributes the manifests name. The browser tests and the hand-testing demo
 * render through it, so they exercise the same contract Livewire, React and
 * Vue implement.
 */
import { chartGeometry, type ChartGeometry, type ChartOptions } from '../src/data/chart';
import { funnelGeometry, type FunnelOptions, type FunnelStepInput } from '../src/data/funnel';

const esc = (value: unknown): string =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const part = (name: string, scope = 'chart') => `data-scope="${scope}" data-part="${name}"`;

/** The attributes the chart controller reads to fill and place the tooltip. */
function tip(source: {
  title: string;
  body: string;
  rows?: unknown;
  anchorX?: string;
  anchorY?: string;
}): string {
  return [
    `data-tooltip-title="${esc(source.title)}"`,
    `data-tooltip-body="${esc(source.body)}"`,
    source.rows ? `data-tooltip-rows="${esc(JSON.stringify(source.rows))}"` : '',
    source.anchorX !== undefined ? `data-anchor-x="${source.anchorX}"` : '',
    source.anchorY !== undefined ? `data-anchor-y="${source.anchorY}"` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

function table(geometry: Pick<ChartGeometry, 'table'>, title: string, scope = 'chart'): string {
  const head = geometry.table.columns.map((column) => `<th scope="col">${esc(column)}</th>`);
  const rows = geometry.table.rows.map(
    (row) =>
      `<tr><th scope="row">${esc(row.label)}</th>${row.cells.map((cell) => `<td><bdi>${esc(cell)}</bdi></td>`).join('')}</tr>`,
  );
  return `<table ${part('table', scope)} aria-label="${esc(title)}"><thead><tr>${head.join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

function legend(geometry: ChartGeometry): string {
  if (!geometry.legend.length) return '';
  const items = geometry.legend.map((item) => {
    const key =
      (item.comparison
        ? 'data-comparison'
        : item.band
          ? 'data-band'
          : `data-series="${item.series}"`) +
      (item.pattern !== undefined ? ` data-pattern="${item.pattern}"` : '');
    return `<li><span ${part('swatch')} ${key} aria-hidden="true"></span>${esc(item.name)}</li>`;
  });
  return `<ul ${part('legend')}>${items.join('')}</ul>`;
}

/** A series pattern's tile (#170): what fills its 6×6 cell, in the pattern ink. */
const PATTERN_TILES: Record<number, string> = {
  2: '<line x1="0" y1="0" x2="0" y2="6"></line>',
  3: '<circle cx="3" cy="3" r="1.2"></circle>',
  4: '<line x1="0" y1="0" x2="6" y2="0"></line>',
  5: '<line x1="0" y1="0" x2="0" y2="6"></line>',
  6: '<line x1="0" y1="0" x2="0" y2="6"></line>',
};
const PATTERN_TURN: Record<number, string> = {
  2: ' patternTransform="rotate(45)"',
  5: ' patternTransform="rotate(-45)"',
};

/** An interactive mark's or row's attributes: a button with its category, or an image. */
function role(
  item: { category?: string; pressed?: boolean; tabIndex?: 0 | -1 },
  fallback: string,
): string {
  if (item.category === undefined) {
    return `role="img"${item.tabIndex !== undefined ? ` tabindex="${item.tabIndex}"` : fallback}`;
  }
  return `role="button" data-category="${esc(item.category)}" aria-pressed="${item.pressed ? 'true' : 'false'}" tabindex="${item.tabIndex ?? 0}"`;
}

function plot(geometry: ChartGeometry, id: string, title: string): string {
  const out: string[] = [];
  const hatch = `${id}-hatch`;
  const patternId = (n: number) => `${id}-pattern-${n}`;
  const patterns = (geometry.patterns ?? [])
    .map(
      (n) =>
        `<pattern id="${esc(patternId(n))}" ${part('pattern')} data-pattern="${n}" width="6" height="6" patternUnits="userSpaceOnUse"${PATTERN_TURN[n] ?? ''}>${PATTERN_TILES[n]}</pattern>`,
    )
    .join('');
  out.push(
    `<defs><pattern id="${esc(hatch)}" ${part('hatch')} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6"></line></pattern>${patterns}</defs>`,
  );
  const overlay = (d: string, n: number | undefined) =>
    n === undefined
      ? ''
      : `<path ${part('patternFill')} data-pattern="${n}" d="${d}" fill="url(#${esc(patternId(n))})" aria-hidden="true"></path>`;
  for (const tick of geometry.ticks) {
    out.push(
      `<line ${part('grid')} x1="${geometry.left}" x2="${geometry.right}" y1="${tick.y}" y2="${tick.y}" aria-hidden="true"></line>`,
      `<text ${part('axis')} x="${geometry.tickX}" y="${tick.textY}" text-anchor="end" aria-hidden="true">${esc(tick.label)}</text>`,
    );
  }
  for (const row of geometry.rowLabels ?? []) {
    out.push(
      `<text ${part('axis')} x="${geometry.tickX}" y="${row.y}" text-anchor="end" aria-hidden="true">${esc(row.label)}</text>`,
    );
  }
  const band = (
    name: string,
    b: { x: string; y: string; width: string; height: string },
    fill = '',
  ) =>
    `<rect ${part(name)} x="${b.x}" y="${b.y}" width="${b.width}" height="${b.height}"${fill} aria-hidden="true"></rect>`;
  for (const range of geometry.annotations?.ranges ?? []) out.push(band('range', range));
  if (geometry.band) out.push(band('band', geometry.band));
  for (const gap of geometry.gaps ?? []) out.push(band('gap', gap, ` fill="url(#${esc(hatch)})"`));
  if (geometry.processing) {
    out.push(band('processing', geometry.processing.band, ` fill="url(#${esc(hatch)})"`));
  }
  if (geometry.expected) {
    out.push(`<path ${part('expected')} d="${geometry.expected}" aria-hidden="true"></path>`);
  }
  for (const area of geometry.areas) {
    out.push(
      `<path ${part('area')} data-series="${area.series}" d="${area.d}" aria-hidden="true"></path>`,
      overlay(area.d, area.pattern),
    );
  }
  if (geometry.comparison?.line) {
    out.push(
      `<path ${part('comparison')} d="${geometry.comparison.line}" aria-hidden="true"></path>`,
    );
  }
  for (const line of geometry.lines) {
    out.push(
      `<path ${part('line')} data-series="${line.series}" d="${line.d}" aria-hidden="true"></path>`,
    );
  }
  for (const tail of geometry.processing?.tails ?? []) {
    out.push(
      `<path ${part('tail')} data-series="${tail.series}" d="${tail.d}" aria-hidden="true"></path>`,
    );
  }
  for (const category of geometry.categories) {
    out.push(
      `<text ${part('axis')} x="${category.x}" y="${geometry.labelY}" text-anchor="middle" aria-hidden="true">${esc(category.label)}</text>`,
    );
  }
  geometry.marks.forEach((mark, position) => {
    const heatStop =
      mark.step !== undefined ? ` tabindex="${position === 0 ? 0 : -1}"` : ' tabindex="0"';
    const common = `${part('mark')} data-index="${mark.index}" data-series="${mark.series}"${mark.pattern !== undefined ? ` data-pattern="${mark.pattern}"` : ''} ${role(mark, heatStop)} aria-label="${esc(mark.label)}" ${tip(mark)}`;
    const empty = mark.empty ? ' data-empty' : '';
    const heat =
      empty + (mark.step !== undefined ? ` data-row="${mark.row}" data-step="${mark.step}"` : '');
    out.push(
      mark.shape === 'path'
        ? `<path ${common}${heat} d="${mark.d}"></path>`
        : `<rect ${common}${heat} x="${mark.x}" y="${mark.y}" width="${mark.width}" height="${mark.height}"></rect>`,
      // Over the mark, and transparent to the pointer, so the mark keeps its events.
      mark.shape === 'path' ? overlay(mark.d, mark.pattern) : '',
    );
  });
  if (geometry.threshold) {
    const t = geometry.threshold;
    out.push(
      `<line ${part('threshold')} x1="${t.x}" x2="${t.x}" y1="${t.top}" y2="${t.bottom}" aria-hidden="true"></line>`,
      t.label
        ? `<text ${part('thresholdLabel')} x="${t.x}" y="${t.labelY}" aria-hidden="true">${esc(t.label)}</text>`
        : '',
    );
  }
  // Over the bars, so a lower previous value's top edge still shows.
  for (const bar of geometry.comparison?.bars ?? []) {
    out.push(
      `<rect ${part('comparison')} data-index="${bar.index}" x="${bar.x}" y="${bar.y}" width="${bar.width}" height="${bar.height}" aria-hidden="true"></rect>`,
    );
  }
  for (const line of geometry.annotations?.lines ?? []) {
    out.push(
      `<line ${part('annotationLine')} x1="${line.x}" x2="${line.x}" y1="${line.top}" y2="${line.bottom}" aria-hidden="true"></line>`,
    );
  }
  for (const point of geometry.points) {
    const dots = point.dots.map(
      (dot) =>
        `<circle ${part('dot')} ${dot.comparison ? 'data-comparison' : `data-series="${dot.series}"`} cx="${dot.cx}" cy="${dot.cy}" r="4"></circle>`,
    );
    out.push(
      `<g ${part('point')} data-index="${point.index}" visibility="hidden" aria-hidden="true"><line ${part('crosshair')} x1="${point.x}" x2="${point.x}" y1="${point.top}" y2="${point.bottom}"></line>${dots.join('')}</g>`,
    );
  }
  if (geometry.value) {
    out.push(
      `<text ${part('value')} x="${geometry.value.x}" y="${geometry.value.y}" text-anchor="middle" aria-hidden="true">${esc(geometry.value.text)}</text>`,
    );
  }
  for (const label of geometry.directLabels ?? []) {
    out.push(
      `<text ${part('directLabel')} data-series="${label.series}" x="${label.x}" y="${label.y}" text-anchor="${label.anchor}" aria-hidden="true">${esc(label.text)}</text>`,
    );
  }
  for (const anomaly of geometry.anomalies ?? []) {
    for (const ring of anomaly.rings) {
      out.push(
        `<circle ${part('ring')} cx="${ring.cx}" cy="${ring.cy}" r="8" aria-hidden="true"></circle>`,
      );
    }
  }
  for (const marker of geometry.annotations?.markers ?? []) {
    out.push(
      `<g ${part('annotation')} role="button" tabindex="0" aria-label="${esc(marker.label)}" data-ids="${esc(JSON.stringify(marker.ids))}"${marker.kind ? ` data-kind="${esc(marker.kind)}"` : ''}${marker.cluster ? ' data-cluster' : ''} ${tip(marker)}><circle ${part('hit')} cx="${marker.cx}" cy="${marker.cy}" r="12"></circle><circle cx="${marker.cx}" cy="${marker.cy}" r="9"></circle><text x="${marker.cx}" y="${Number(marker.cy) + 4}">${esc(marker.text)}</text></g>`,
    );
  }
  for (const anomaly of geometry.anomalies ?? []) {
    const cx = Number(anomaly.cx);
    const cy = Number(anomaly.cy);
    out.push(
      `<g ${part('anomaly')} role="button" tabindex="0" aria-label="${esc(anomaly.label)}" data-id="${esc(anomaly.id)}"${anomaly.cluster ? ` data-ids="${esc(JSON.stringify(anomaly.ids))}" data-cluster` : ''} data-index="${anomaly.index}" ${tip(anomaly)}><circle ${part('hit')} cx="${cx}" cy="${cy}" r="12"></circle><path d="M${cx} ${cy - 9} l9 9 l-9 9 l-9 -9 Z"></path><text x="${cx}" y="${cy + 4}">!</text></g>`,
    );
  }
  return `<svg ${part('plot')} viewBox="0 0 ${geometry.width} ${geometry.height}" style="--apui-_plot-width: ${geometry.width}" role="group" aria-label="${esc(title)}">${out.join('')}</svg>`;
}

function rows(geometry: ChartGeometry): string {
  const items = (geometry.rows ?? []).map((row) => {
    const comparison =
      row.comparisonSize !== undefined
        ? `<span ${part('comparison')} style="--apui-_size: ${row.comparisonSize}%" aria-hidden="true"></span>`
        : '';
    return `<li ${part('row')}${row.other ? ' data-other' : ''}><span ${part('rowLabel')} dir="auto">${esc(row.title)}</span><span ${part('track')}><span ${part('mark')} data-index="${row.index}" data-series="${row.series}" ${role(row, ' tabindex="0"')} aria-label="${esc(row.label)}" ${tip(row)}><span ${part('bar')} style="--apui-_size: ${row.size}%" aria-hidden="true"></span></span>${comparison}</span><span ${part('value')} aria-hidden="true">${esc(row.value)}</span></li>`;
  });
  return `<ul ${part('rows')}>${items.join('')}</ul>`;
}

export interface ChartMarkupOptions extends ChartOptions {
  id?: string;
  description?: string;
  tabular?: boolean;
  /** Adds x-data="apuiChart", as the Livewire view does. */
  alpine?: boolean;
}

/** A Chart, rendered. */
export function chartMarkup(series: unknown, options: ChartMarkupOptions = {}): string {
  const geometry = chartGeometry(series, options);
  const id = options.id ?? 'chart';
  const title = options.title ?? '';
  const scale = geometry.scale
    ? `<div ${part('scale')} aria-hidden="true"><span>${esc(geometry.scale.low)}</span>${geometry.scale.steps
        .map(
          (step) =>
            `<span ${part('scaleStep')} data-step="${step.step}" title="${esc(`${step.from} – ${step.to}`)}"></span>`,
        )
        .join('')}<span>${esc(geometry.scale.high)}</span></div>`
    : '';
  return `<div id="${esc(id)}" class="apui-card apui-chart" ${part('root')} data-type="${geometry.type}"${geometry.orientation ? ` data-orientation="${geometry.orientation}"` : ''}${geometry.dimension !== undefined ? ` data-dimension="${esc(geometry.dimension)}"` : ''}${options.alpine === false ? '' : ' x-data="apuiChart"'}>
  <div ${part('header')}><div><h3 ${part('title')}>${esc(title)}</h3>${options.description ? `<p ${part('description')}>${esc(options.description)}</p>` : ''}</div>${legend(geometry)}</div>
  <div ${part('body')}>${geometry.orientation ? rows(geometry) : plot(geometry, id, title)}<div ${part('tooltip')} aria-hidden="true" hidden></div></div>
  ${scale}${options.tabular ? table(geometry, title) : ''}
</div>`;
}

export interface FunnelMarkupOptions extends FunnelOptions {
  id?: string;
  title?: string;
  description?: string;
  layout?: 'bars' | 'rows';
  tabular?: boolean;
}

/** A FunnelChart, rendered. */
export function funnelMarkup(steps: FunnelStepInput[], options: FunnelMarkupOptions = {}): string {
  const geometry = funnelGeometry(steps, options);
  const f = (name: string) => part(name, 'funnel-chart');
  const layout = options.groups?.length ? 'groups' : (options.layout ?? 'rows');
  const title = options.title ?? '';
  const legendMarkup = `<ul ${f('legend')}><li><span ${f('swatch')} aria-hidden="true"></span>${esc(geometry.legend.continued)}</li><li><span ${f('swatch')} data-dropped aria-hidden="true"></span>${esc(geometry.legend.droppedOff)}</li></ul>`;
  const name = (step: (typeof geometry.steps)[number]) =>
    `<span ${f('number')} aria-hidden="true">${step.number}</span><span ${f('name')}>${esc(step.name)}</span>`;
  let body: string;
  if (layout === 'bars') {
    body = `<ol ${f('steps')}>${geometry.steps
      .map(
        (step) =>
          `<li ${f('step')}><div ${f('column')} role="img" aria-label="${esc(step.label)}"><span ${f('lost')} style="--apui-_size: ${step.lost}%"></span><span ${f('bar')} style="--apui-_size: ${step.size}%"></span></div><span ${f('name')}>${esc(`${step.number} · ${step.name}`)}</span><span ${f('value')}>${esc(step.value)}</span><span ${f('conversion')}>${esc(step.conversion)}</span></li>`,
      )
      .join('')}</ol>`;
  } else if (layout === 'groups') {
    body = `<table ${f('groups')} aria-label="${esc(title)}"><thead><tr><th scope="col">${esc(geometry.headers.step)}</th>${geometry.groups
      .map(
        (group) =>
          `<th scope="col"><button type="button" ${f('group')} data-index="${group.index}" aria-label="${esc(group.label)}" dir="auto">${esc(group.name)}</button><span ${f('summary')}><bdi>${esc(group.summary)}</bdi></span></th>`,
      )
      .join('')}</tr></thead><tbody>${geometry.steps
      .map(
        (step) =>
          `<tr><th scope="row">${name(step)}</th>${geometry.groups
            .map((group) => {
              const cell = group.cells[step.index]!;
              return `<td><span ${f('track')} aria-hidden="true"><span ${f('continued')} style="--apui-_size: ${cell.continued}%"></span>${cell.dropoff !== null ? `<span ${f('dropoff')} style="--apui-_size: ${cell.dropoff}%"></span>` : ''}</span><span ${f('cell')}><bdi>${esc(cell.text)}</bdi></span></td>`;
            })
            .join('')}</tr>`,
      )
      .join('')}</tbody></table>`;
  } else {
    const h = geometry.headers;
    const heads = [
      h.step,
      '',
      h.value,
      h.fromPrevious,
      h.fromStart,
      h.dropped,
      ...(geometry.hasTime ? [h.time] : []),
    ];
    body = `<table ${f('rows')} aria-label="${esc(title)}"><thead><tr>${heads.map((head) => `<th scope="col">${esc(head)}</th>`).join('')}</tr></thead><tbody>${geometry.steps
      .map((step) => {
        const drop =
          step.dropoff !== null
            ? step.dropLabel
              ? `<button type="button" ${f('dropoff')} data-index="${step.index}" aria-label="${esc(step.dropLabel)}" style="--apui-_size: ${step.dropoff}%"></button>`
              : `<span ${f('dropoff')} style="--apui-_size: ${step.dropoff}%"></span>`
            : '';
        const coverage = step.coverage
          ? `<button type="button" class="apui-badge" data-variant="outline" data-color="info" data-size="sm" ${f('coverage')} data-index="${step.index}" aria-label="${esc(step.coverageLabel)}">${esc(step.coverage)}</button>`
          : '';
        const cell = (label: string, value: string) =>
          `<td ${f('cell')} data-label="${esc(label)}"><bdi>${esc(value)}</bdi></td>`;
        return `<tr><th scope="row">${name(step)}${step.description ? `<span ${f('description')}>${esc(step.description)}</span>` : ''}</th><td><span ${f('track')}><span ${f('continued')} aria-hidden="true" style="--apui-_size: ${step.continued}%"></span>${drop}</span></td><td ${f('cell')} data-label="${esc(h.value)}">${coverage}<bdi>${esc(step.value)}</bdi></td>${cell(h.fromPrevious, step.fromPrevious)}${cell(h.fromStart, step.fromStart)}${cell(h.dropped, step.dropped)}${geometry.hasTime ? cell(h.time, step.time ?? '—') : ''}</tr>`;
      })
      .join('')}</tbody></table>`;
  }
  return `<div id="${esc(options.id ?? 'funnel')}" class="apui-card apui-funnel-chart" ${f('root')} data-layout="${layout === 'groups' ? 'rows' : layout}"${layout === 'groups' ? ' data-groups' : ''}>
  <div ${f('header')}><div><h3 ${f('title')}>${esc(title)}</h3>${options.description ? `<p ${f('description')}>${esc(options.description)}</p>` : ''}</div></div>
  ${legendMarkup}
  <div ${f('body')}>${body}</div>
  ${options.tabular && layout === 'bars' ? table(geometry, title, 'funnel-chart') : ''}
</div>`;
}

// GeoMap (#171, D-071): appended here so the chart and map share helpers.
import { geoMapGeometry, type GeoMapOptions } from '../src/data/geo';

export interface GeoMapMarkupOptions extends GeoMapOptions {
  id?: string;
  description?: string;
  tabular?: boolean;
  /** Adds x-data="apuiGeoMap", as the Livewire view does. */
  alpine?: boolean;
}

/** A GeoMap, rendered. */
export function geoMapMarkup(data: unknown, options: GeoMapMarkupOptions = {}): string {
  const geometry = geoMapGeometry(data, options);
  const g = (name: string) => part(name, 'geo-map');
  const title = options.title ?? '';
  const tiles = geometry.tiles.map((tile) => {
    const place = `data-code="${esc(tile.code)}" data-row="${tile.row}" data-column="${tile.column}" data-step="${tile.step}" style="--apui-_row: ${tile.row + 1}; --apui-_column: ${tile.column + 1}"`;
    const tip =
      tile.amount !== null
        ? ` data-tooltip-title="${esc(tile.title)}" data-tooltip-body="${esc(tile.body)}"`
        : '';
    const text = tile.amount !== null ? esc(tile.short) : '';
    if (tile.interactive) {
      return `<button type="button" ${g('tile')} ${place} data-index="${tile.index}" data-value="${tile.amount}" aria-label="${esc(tile.label)}" aria-pressed="${tile.selected}" tabindex="${tile.tabStop ? 0 : -1}"${tip}><span aria-hidden="true">${text}</span></button>`;
    }
    return `<span ${g('tile')} ${place}${tip} aria-hidden="true">${text}</span>`;
  });
  const grid = geometry.interactive
    ? `<div ${g('grid')} role="group" aria-label="${esc(title)}" style="--apui-_columns: ${geometry.columns}; --apui-_rows: ${geometry.rows}">${tiles.join('')}</div>`
    : `<div ${g('grid')} role="img" aria-label="${esc(geometry.label)}" style="--apui-_columns: ${geometry.columns}; --apui-_rows: ${geometry.rows}">${tiles.join('')}</div>`;
  const scale = geometry.scale
    ? `<div ${g('scale')} aria-hidden="true"><span>${esc(geometry.scale.low)}</span>${geometry.scale.steps
        .map(
          (step) =>
            `<span ${g('scaleStep')} data-step="${step.step}" title="${esc(`${step.from} – ${step.to}`)}"></span>`,
        )
        .join('')}<span>${esc(geometry.scale.high)}</span></div>`
    : '';
  const message = geometry.message ? `<p ${g('message')}>${esc(geometry.message)}</p>` : '';
  return `<div id="${esc(options.id ?? 'geo-map')}" class="apui-card apui-geo-map" ${g('root')}${geometry.state !== 'ready' ? ` data-state="${geometry.state}"` : ''}${geometry.dimension ? ` data-dimension="${esc(geometry.dimension)}"` : ''}${options.alpine === false ? '' : ' x-data="apuiGeoMap"'}>
  <div ${g('header')}><div><h3 ${g('title')}>${esc(title)}</h3>${options.description ? `<p ${g('description')}>${esc(options.description)}</p>` : ''}</div></div>
  <div ${g('body')}>${grid}${message}<div ${g('tooltip')} aria-hidden="true" hidden></div></div>
  ${scale}${options.tabular ? table(geometry, title, 'geo-map') : ''}
</div>`;
}
