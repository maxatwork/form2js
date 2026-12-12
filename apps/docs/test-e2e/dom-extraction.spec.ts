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
    const readSelection = () => ({
      native: Object.fromEntries(new FormData(form)),
      extracted: extract(form),
      includeDisabled: extract(form, { getDisabled: true })
    });

    const withHtmlWrapper = readSelection();
    const option = form.querySelector('select[name="blocked"] optgroup > div > option');
    if (!option) {
      throw new Error("Missing wrapped option");
    }

    const foreignGroup = document.createElementNS("http://www.w3.org/2000/svg", "optgroup");
    option.replaceWith(foreignGroup);
    foreignGroup.append(option);
    return { withHtmlWrapper, withForeignWrapper: readSelection() };
  });

  const expected = {
    native: { allowed: "visible" },
    extracted: { allowed: "visible" },
    includeDisabled: { blocked: "hidden", allowed: "visible" }
  };
  expect(result.withHtmlWrapper).toEqual(expected);
  expect(result.withForeignWrapper).toEqual(expected);
});
