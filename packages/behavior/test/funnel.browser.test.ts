/**
 * FunnelChart's stacked step rows in Chromium (CHART-14): under 36rem the
 * rows stack and each number shows its column's name before it, as empty
 * CSS alt text, so assistive technology reads the cell once, through its
 * column header, and the table keeps its rows and cells.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { close, open } from './browser';
import { funnelMarkup } from './chart-markup';

const css = [
  join(__dirname, '../../tokens/generated/tokens.css'),
  join(__dirname, '../../css/src/components/funnel-chart.css'),
]
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');

afterAll(close);

describe('stacked step rows (CHART-14)', () => {
  it('shows the column name but leaves it out of the cell’s accessible name', async () => {
    const { page } = await open(
      `<style>${css}</style><div style="inline-size: 320px">${funnelMarkup(
        [
          { label: 'Viewed pricing', value: 10 },
          { label: 'Signup', value: 4 },
        ],
        { layout: 'rows', title: 'Signup' },
      )}</div>`,
    );
    expect(
      await page.$eval(
        '[data-part="cell"][data-label]',
        (cell) => getComputedStyle(cell, '::before').content,
      ),
    ).toBe('"Count" / ""');
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = (await cdp.send('Accessibility.getFullAXTree')) as {
      nodes: { role?: { value: string }; name?: { value: string } }[];
    };
    const named = (role: string) =>
      nodes.filter((node) => node.role?.value === role).map((node) => node.name?.value ?? '');
    expect(named('table')).toEqual(['Signup']);
    expect(named('row').length).toBeGreaterThanOrEqual(3);
    expect(named('cell')).toContain('10');
    expect(named('cell').some((name) => name.startsWith('Count'))).toBe(false);
  });
});
