---
"@form2js/js2form": patch
---

Fix `objectToForm` and `mapFieldsByName` skipping every field nested inside a named non-field element (for example `<fieldset name="...">`, or any element with an `id` when `useIdIfEmptyName` is enabled).
