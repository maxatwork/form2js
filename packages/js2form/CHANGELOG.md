# @form2js/js2form

## 3.4.4

### Patch Changes

- @form2js/core@3.4.4

## 3.4.3

### Patch Changes

- 38d8d5e: Preserve nested numeric, Unicode, and punctuation-prefixed object keys when parsing and populating forms, including keys on objects inside arrays. Numeric object keys map to literal fields such as `tags.0`. Use an array for checkbox groups or multi-selects named `tags` or `tags[]`.
- Updated dependencies [38d8d5e]
  - @form2js/core@3.4.3

## 3.4.2

### Patch Changes

- 8995c5d: Keep distinct indexed array paths isolated, honor custom delimiters and deeply nested arrays when populating forms, and point browser standalone exports at the emitted bundles. Keep bracket scanning linear on malformed names. Simplify adapters while preserving their public entry points and defaults.
- Updated dependencies [8995c5d]
  - @form2js/core@3.4.2

## 3.4.1

### Patch Changes

- 058bcd2: Hardened the repository and documentation toolchain against known dependency security advisories and refreshed the lockfile. This is a maintenance release with no public API changes.
- Updated dependencies [058bcd2]
  - @form2js/core@3.4.1

## 3.2.0

### Minor Changes

- Restore Rails-style bracket path compatibility across parsing and form population, align DOM checkbox and radio handling with native browser submission behavior, and add explicit `SKIP_NODE` callback support for DOM extraction.

### Patch Changes

- Updated dependencies
  - @form2js/core@3.3.0

## 3.1.4

### Patch Changes

- Republish the package metadata and package-level README improvements across all public packages after fixing publish configuration.
- Updated dependencies
  - @form2js/core@3.2.2

## 3.1.3

### Patch Changes

- Add npm package metadata (`license`, `bugs`, `keywords`) and publish package-level README files for all public packages.
- Updated dependencies
  - @form2js/core@3.2.1

## 3.1.2

### Patch Changes

- Updated dependencies [4d2f923]
  - @form2js/core@3.2.0

## 3.1.1

### Patch Changes

- 77b8543: Hardened parser security by rejecting unsafe key path segments by default and aligned DOM extraction with HTML semantics (disabled fieldsets, no button-like inputs). Added a writer hook, improved multi-select mapping, tightened ESLint, added a version bump script, and aligned packages to 3.1.0 with updated docs, tests, and repo/website links.

      New Features
          Added allowUnsafePathSegments option across core, dom, form-data, and jQuery plugin to explicitly allow trusted unsafe segments.
          Added nodeCallback to objectToForm/js2form; returning false skips default assignment for that node.
          Improved multi-select handling: matches names with [] and bare-name fallbacks without per-option keys.
          Added bump-version script to sync workspace versions and ranges; bumped packages to 3.1.0.
          Enabled vitest for examples and added smoke tests; updated tsconfig and lint script.

      Bug Fixes
          Prevented prototype pollution by blocking "proto", "prototype", and "constructor" path tokens by default.
          objectToEntries now serializes only own enumerable properties.
          DOM extraction respects disabled fieldset rules (legend exception) and excludes button-like inputs even when skipEmpty is false.
          ESLint config now errors on unsafe TypeScript operations (no-unsafe-* rules).

- Updated dependencies [77b8543]
  - @form2js/core@3.1.1
