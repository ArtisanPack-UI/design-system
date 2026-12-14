/**
 * Vitest helper for React (#41): renders a component on the server and checks
 * it against its manifest.
 *
 * ```ts
 * import { expectReactParity } from '@artisanpack-ui/testing/react';
 * import { Button } from '../src';
 *
 * it('matches the manifest', () => expectReactParity(Button, 'Button'));
 * ```
 */
import { type ComponentManifest, loadManifest } from '@artisanpack-ui/manifest';
import { type ComponentType, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { checkParity, ParityError, type ParityOptions } from './parity';

export interface ReactParityOptions extends ParityOptions {
  /** A manifests directory other than the package's. */
  manifests?: string;
  /** Validate the manifest as a satellite package's own component (#144). */
  external?: boolean;
}

const resolve = (manifest: ComponentManifest | string, dir?: string, external?: boolean) =>
  typeof manifest === 'string' ? loadManifest(manifest, dir, { external }) : manifest;

/** The problems with a React component, empty when it matches (or doesn't ship in React). */
export function checkReactParity(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any component
  component: ComponentType<any>,
  manifest: ComponentManifest | string,
  options: ReactParityOptions = {},
): Promise<string[]> {
  const resolved = resolve(manifest, options.manifests, options.external);
  return checkParity(
    resolved,
    'react',
    (props, content) => renderToStaticMarkup(createElement(component, props, content ?? undefined)),
    options,
  );
}

/** Throws a {@link ParityError} listing every drift from the manifest. */
export async function expectReactParity(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any component
  component: ComponentType<any>,
  manifest: ComponentManifest | string,
  options: ReactParityOptions = {},
): Promise<void> {
  const resolved = resolve(manifest, options.manifests, options.external);
  const problems = await checkReactParity(component, resolved, options);
  if (problems.length) throw new ParityError(resolved.name, 'react', problems);
}
