/**
 * Lints the docs examples in examples/<Name>/ for mistakes that only show up
 * once someone copies them into an app.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const examples = join(__dirname, '..', 'examples');

function bladeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return bladeFiles(path);
    return entry.name.endsWith('.blade.php') ? [path] : [];
  });
}

const files = bladeFiles(examples).map((path) => ({
  file: relative(examples, path),
  source: readFileSync(path, 'utf8'),
}));

/** A component start tag with a Blade directive call inside an attribute value. */
const directiveInTag = /<x-artisanpack-[a-z-]+(?:[^>"]|"[^"]*")*"[^"]*@\w+\(/g;

describe('Blade examples', () => {
  it('finds the examples', () => {
    expect(files.length).toBeGreaterThan(100);
  });

  it('never put a @directive() inside a component tag attribute (Blade emits it verbatim)', () => {
    const offenders = files.flatMap(({ file, source }) =>
      [...source.matchAll(directiveInTag)].map((match) => `${file}: ${match[0].slice(0, 80)}`),
    );
    expect(offenders).toEqual([]);
  });

  it('flags a directive in a component attribute', () => {
    const sample = `<x-artisanpack-button x-on:click="go( @js( $id ) )">Go</x-artisanpack-button>`;
    expect(sample.match(directiveInTag)).not.toBeNull();
    const fixed = `<x-artisanpack-button x-on:click="go( {{ \\Illuminate\\Support\\Js::from( $id ) }} )">Go</x-artisanpack-button>`;
    expect(fixed.match(directiveInTag)).toBeNull();
  });

  it("never assign to $errors, Laravel's shared error bag", () => {
    const offenders = files
      .filter(({ source }) => /\$errors\s*=[^=]/.test(source))
      .map((f) => f.file);
    expect(offenders).toEqual([]);
  });
});
