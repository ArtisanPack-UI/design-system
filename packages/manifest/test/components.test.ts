/**
 * The CI check (#26): every manifest in components/ validates, and the PHP
 * output is current.
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { buildPhp, OUTPUT } from '../scripts/build-php.mjs';
import { validateManifests } from '../src/validate';

const root = join(__dirname, '..');
const files = readdirSync(join(root, 'components')).filter((name) => name.endsWith('.json'));

describe('components/', () => {
  it('has the Button sample', () => {
    expect(files).toContain('Button.json');
  });

  it('validates every manifest', () => {
    const sources = files.map((file) => ({
      data: JSON.parse(readFileSync(join(root, 'components', file), 'utf8')),
      file,
    }));
    expect(validateManifests(sources).errors).toEqual([]);
  });

  it("lists Table's rowLabel as a React and Vue callback (#141)", () => {
    const table = JSON.parse(readFileSync(join(root, 'components', 'Table.json'), 'utf8'));
    const rowLabel = table.props.find((prop: { name: string }) => prop.name === 'rowLabel');
    expect(rowLabel).toMatchObject({ type: 'function', stacks: ['react', 'vue'] });
  });

  it('marks none of its own manifests external (#144)', () => {
    const external = files.filter(
      (file) => JSON.parse(readFileSync(join(root, 'components', file), 'utf8')).external,
    );
    expect(external).toEqual([]);
  });

  it('declares no announce event: it is the Announcer contract, not a component event (D-073)', () => {
    const declaring = files.filter((file) =>
      (JSON.parse(readFileSync(join(root, 'components', file), 'utf8')).events ?? []).some(
        (event: { name: string }) => event.name === 'announce',
      ),
    );
    expect(declaring).toEqual([]);
  });

  it('puts a feature a stack is still waiting for in differences, not capabilities', () => {
    const waiting = files.flatMap((file) => {
      const { stacks } = JSON.parse(readFileSync(join(root, 'components', file), 'utf8'));
      return Object.entries(stacks ?? {}).flatMap(([stack, entry]) =>
        ((entry as { capabilities?: string[] } | false)
          ? ((entry as { capabilities?: string[] }).capabilities ?? [])
          : []
        )
          .filter((text) => /until then|wait for/i.test(text))
          .map(() => `${file} ${stack}`),
      );
    });
    expect(waiting).toEqual([]);
    const chart = JSON.parse(readFileSync(join(root, 'components', 'Chart.json'), 'utf8'));
    expect(chart.stacks.livewire.differences?.length).toBeGreaterThan(0);
  });

  it('writes US spellings in the text that becomes the component pages', () => {
    const british = /(?<![\w`-])(?:colours?|coloured|grey|labelled|centre)(?![\w`-])/i;
    const sources = [
      ...files.map((file) => join('components', file)),
      ...readdirSync(join(root, 'examples')).map((name) => join('examples', name, 'examples.json')),
    ];
    expect(sources.filter((file) => british.test(readFileSync(join(root, file), 'utf8')))).toEqual(
      [],
    );
  });

  it('gives no component new since 1.0 a labels table: its strings go in `strings` (D-092)', () => {
    // 1.0's components were built from issues up to #65; 1.1's start at #141.
    const withLabels = files
      .map((file) => JSON.parse(readFileSync(join(root, 'components', file), 'utf8')))
      .filter((manifest) => manifest.issue >= 141)
      .filter((manifest) =>
        (manifest.props ?? []).some(
          (prop: { name: string; type: string | string[] }) =>
            prop.name === 'labels' && [prop.type].flat().includes('object'),
        ),
      )
      .map((manifest) => manifest.name);
    expect(withLabels).toEqual([]);
  });

  it('keeps generated/manifests.php up to date', () => {
    expect(readFileSync(join(root, OUTPUT), 'utf8')).toBe(buildPhp());
  });
});

const hasPhp = (() => {
  try {
    execFileSync('php', ['-v'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
})();

describe('PHP loader', () => {
  it.skipIf(!hasPhp)('loads the same Button as the JSON', () => {
    const script = `
      require ${JSON.stringify(join(root, 'php', 'ComponentManifest.php'))};
      require ${JSON.stringify(join(root, 'php', 'ManifestRepository.php'))};
      $repo = ArtisanPackUI\\DesignSystem\\Manifest\\ManifestRepository::fromFile();
      $button = $repo->get( 'Button' );
      echo json_encode( [
        'manifest' => $button->toArray(),
        'has' => [ $repo->has( 'Button' ), $repo->has( 'Nope' ) ],
        'vue' => $button->shipsIn( 'vue' ),
        'tag' => $button->bladeTag(),
        'parts' => $button->partNames(),
        'livewire' => array_keys( $repo->forStack( 'livewire' ) ),
      ] );
      try { $repo->get( 'Nope' ); } catch ( OutOfBoundsException $e ) { fwrite( STDERR, $e->getMessage() ); }
    `;
    const output = JSON.parse(execFileSync('php', ['-r', script], { encoding: 'utf8' }));
    const json = JSON.parse(readFileSync(join(root, 'components', 'Button.json'), 'utf8'));
    delete json.$schema;
    expect(output.manifest).toEqual(json);
    expect(output.has).toEqual([true, false]);
    expect(output.vue).toBe(true);
    expect(output.tag).toBe('x-artisanpack-button');
    expect(output.parts).toEqual(json.parts.map((p: { name: string }) => p.name));
    expect(output.livewire).toContain('Button');
  });
});
