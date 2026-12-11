import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import type { formToObject } from "@form2js/dom";

test("DOM extraction omits wrapped options in disabled optgroups", async ({ page }) => {
  await page.setContent(`
    <form>
      <select name="blocked" style="appearance: base-select">
        <optgroup label="Blocked" disabled>
          <div><option value="hidden" selected>Hidden</option></div>
        </optgroup>
      </select>
      <select name="allowed" style="appearance: base-select">
        <optgroup label="Allowed">
          <div><option value="visible" selected>Visible</option></div>
        </optgroup>
      </select>
    </form>
  `);
  await expect(page.locator('select[name="blocked"] optgroup > div > option')).toHaveCount(1);

  const bundle = new URL("../../../packages/dom/dist/standalone.global.js", import.meta.url);
  await page.addScriptTag({ path: fileURLToPath(bundle) });

  const result = await page.evaluate(() => {
    const form = document.forms[0];
    const { formToObject: extract } = window as typeof window & { formToObject: typeof formToObject };
    return {
      native: Object.fromEntries(new FormData(form)),
      extracted: extract(form),
      includeDisabled: extract(form, { getDisabled: true })
    };
  });

  expect(result).toEqual({
    native: { allowed: "visible" },
    extracted: { allowed: "visible" },
    includeDisabled: { blocked: "hidden", allowed: "visible" }
  });
});
