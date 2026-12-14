---
'@artisanpack-ui/manifest': minor
'@artisanpack-ui/testing': minor
---

Run the quality gates for components outside the design system, such as a satellite package's `ec-*` components (#144, D-062).

- Manifests can be `external`: their own root class and token prefix, any non-empty set of stacks and their own prop names, with every parity check still applied. Set it per manifest, or for a run with the gates config's `external`, `apui-gates fixtures --external`, `apui-gates checklist --external`, or the React and Vue parity helpers' `external` option. `validateManifest(s)` and `loadManifest(s)` take `{ external }`.
- `BladeFixtureHost` renders a satellite's own tag: `prefix: 'x-ecommerce-storefront::'`, or `tags` per component. `ManifestParity::forBlade` and `toMatchManifest` take a `tag`, and `ComponentManifest::bladeTag()` a prefix.
- The testing README and docs describe the recipe for a satellite's gates.
