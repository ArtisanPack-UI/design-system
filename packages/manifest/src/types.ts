/**
 * Types for a component manifest. They mirror `schema/component.schema.json`.
 *
 * @packageDocumentation
 */

/** The stacks a component can ship in. */
export type Stack = 'livewire' | 'react' | 'vue';

/** Every stack, in output order. */
export const STACKS: readonly Stack[] = ['livewire', 'react', 'vue'];

export type ManifestStatus = 'planned' | 'draft' | 'stable' | 'deprecated';

/** `function` is a callback, such as Table's `rowLabel`. */
export type PropType =
  'string' | 'boolean' | 'number' | 'enum' | 'object' | 'array' | 'node' | 'function';

/** How a component ships in one stack. */
export interface StackEntry {
  /** The Blade tag without `x-artisanpack-` (`button`), or the React/Vue component name. */
  name: string;
  capabilities?: string[];
  /** Per-stack capability differences, in prose (D-003). */
  differences?: string[];
}

export interface ManifestProp {
  name: string;
  type: PropType;
  values?: string[];
  default?: unknown;
  required?: boolean;
  description: string;
  /** Why the prop is deprecated and what replaces it. */
  deprecated?: string;
  /** Set only when the prop exists in some stacks. */
  stacks?: Stack[];
  a11y?: string;
  /**
   * Props the prop only takes effect with, such as a horizontal bar chart's
   * limit. The parity checks look for its effect against a render with these.
   */
  fixture?: Record<string, unknown>;
}

export interface ManifestPart {
  name: string;
  element?: string;
  description: string;
  /**
   * Props that make this part render when the fixture's `parts` props can't,
   * such as a chart type's own parts. The parity checks render with both.
   */
  fixture?: Record<string, unknown>;
}

export interface ManifestSlot {
  name: string;
  description: string;
  scoped?: boolean;
  parameters?: string[];
}

export interface ManifestEvent {
  /** The kebab-case concept name, such as `value-change` or `row-click`. */
  name: string;
  description: string;
  payload?: string;
}

export interface ManifestA11y {
  role?: string;
  /** Other roles the root takes in some states, such as `alert` for an error toast. */
  roles?: string[];
  element?: string;
  keyboard?: { keys: string; action: string }[];
  requirements: string[];
  /** WCAG success criteria, such as `2.5.8`. */
  wcag?: string[];
}

/** One component's API contract. */
export interface ComponentManifest {
  $schema?: string;
  name: string;
  description: string;
  status: ManifestStatus;
  issue?: number;
  /** A component outside the design system (#144): see `ValidateOptions.external`. */
  external?: boolean;
  rootClass: string;
  stacks: Record<Stack, StackEntry | false>;
  props: ManifestProp[];
  variants?: string[];
  sizes?: string[];
  colors?: string[];
  parts: ManifestPart[];
  slots?: ManifestSlot[];
  events?: ManifestEvent[];
  a11y: ManifestA11y;
  tokens?: string[];
  fixture?: ManifestFixture;
}

/** How the quality gates render a component (#39 to #41). */
export interface ManifestFixture {
  /** Text for the default slot, or children in React and Vue. */
  content?: string;
  /** Props every fixture case gets. */
  props?: Record<string, unknown>;
  /** Props that make every optional part render, for the parity checks. */
  parts?: Record<string, unknown>;
  /** The states to render, overriding the derived ones. */
  states?: string[];
}

/** One validation problem. `path` is a JSON pointer into the manifest, or `''` for the root. */
export interface ManifestError {
  path: string;
  message: string;
}

/** How a manifest is validated. */
export interface ValidateOptions {
  /**
   * Treat every manifest as external (#144), as a manifest's own `external`
   * does: any root class and token prefix, any non-empty set of stacks, and
   * the package's own prop names. The schema and the props, parts, states,
   * a11y and fixture checks still apply.
   */
  external?: boolean;
}

export interface ValidationResult {
  valid: boolean;
  errors: ManifestError[];
}
