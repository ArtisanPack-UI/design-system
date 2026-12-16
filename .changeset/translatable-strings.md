---
'@artisanpack-ui/behavior': minor
---

Make every built-in string translatable through one catalogue (#128, D-091).

- `lang/en.json`, generated from the new `BEHAVIOR_STRINGS` registry: every label, hint, announcement and error the package writes itself, keyed by its English text. Locale catalogues ship beside it as `@artisanpack-ui/behavior/lang/<locale>.json`.
- `translateStrings(table, catalogue)` and `translateText(text, catalogue)` look strings up in a catalogue, so an app can load a package catalogue, spread its own overrides over it and pass the result to the components.
- The English fallbacks that were inline are now tables: `DATE_PICKER_LABELS`, `TOAST_LABELS`, `IMAGE_LIBRARY_STRINGS` and `GEO_US_NAMES`.
- `npm run i18n:check` fails CI when `en.json` is stale or a locale file is missing keys, has extra or empty ones, or changes a string's placeholders.
