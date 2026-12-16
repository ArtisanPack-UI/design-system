/**
 * Components the design system added after the Phase 0 snapshot: they have a
 * manifest in packages/manifest/components but no legacy export, so the
 * parity matrix lists them from the manifest's own stacks.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { repoRoot } from './paths.mjs';
import { STACKS } from './diff.mjs';

export const manifestsDir = join( repoRoot, 'packages/manifest/components' );

/**
 * Reads every component manifest.
 *
 * @param {string} dir The manifests directory.
 * @returns {Array<object>} The manifests, sorted by file name.
 */
export function readManifests( dir = manifestsDir ) {
	return readdirSync( dir )
		.filter( ( file ) => file.endsWith( '.json' ) )
		.sort()
		.map( ( file ) => JSON.parse( readFileSync( join( dir, file ), 'utf8' ) ) );
}

/**
 * The manifests with no row in the component map, as matrix entries.
 *
 * @param {Array<{canonical: string}>} map       The Phase 0 component map.
 * @param {Array<object>}             manifests The component manifests.
 * @returns {Array<{canonical: string, issue: number|null, status: string|null, livewire: string[], react: string[], vue: string[], note: string}>} One entry per new component.
 */
export function newComponents( map, manifests ) {
	const known = new Set( map.map( ( entry ) => entry.canonical ) );

	return manifests
		.filter( ( manifest ) => ! known.has( manifest.name ) )
		.map( ( manifest ) => ( {
			canonical: manifest.name,
			issue: manifest.issue ?? null,
			status: manifest.status ?? null,
			...Object.fromEntries( STACKS.map( ( stack ) => [ stack, manifest.stacks?.[ stack ] ? [ manifest.stacks[ stack ].name ] : [] ] ) ),
			note: STACKS.flatMap( ( stack ) => ( manifest.stacks?.[ stack ]?.differences ?? [] ).map( ( text ) => `${ stack }: ${ text }` ) ).join( ' ' ),
		} ) );
}
