// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import {
  flattenDataForForm,
  js2form,
  mapFieldsByName,
  objectToForm,
} from "../src/index";

describe("objectToForm", () => {
  it.each([".", "/", "::", "$&"])("populates three-dimensional arrays with delimiter %s", (delimiter) => {
    document.body.innerHTML = `
      <form id="cube">
        <input name="data${delimiter}cube[8][3][5]" />
        <input name="data${delimiter}cube[8][3][9]" />
        <input name="data${delimiter}cube[8][7][4]" />
        <input name="data${delimiter}cube[2][1][8]" />
      </form>
    `;

    objectToForm("cube", { data: { cube: [[["A", "B"], ["C"]], [["D"]]] } }, { delimiter });

    expect(Array.from(document.querySelectorAll("input")).map((input) => input.value)).toEqual([
      "A", "B", "C", "D"
    ]);
  });

  it.each(["/", "::", "$&"])("populates nested fields and arrays with delimiter %s", (delimiter) => {
    document.body.innerHTML = `
      <form id="customDelimiter">
        <input name="person${delimiter}first.last" value="existing" />
        <input name="person${delimiter}items[5][title]" />
        <input name="person${delimiter}items[8][title]" />
        <input name="person${delimiter}matrix[8][3]" />
        <input name="person${delimiter}matrix[8][9]" />
        <input type="checkbox" name="person${delimiter}roles[]" value="watch" />
        <select name="person${delimiter}colors[]" multiple>
          <option value="red">Red</option><option value="blue">Blue</option>
        </select>
      </form>
    `;

    objectToForm("customDelimiter", {
      person: {
        "first.last": "Neo",
        items: [{ title: "First" }, { title: "Second" }],
        matrix: [["north", "south"]],
        roles: ["watch"],
        colors: ["blue"]
      }
    }, { delimiter });

    const inputs = Array.from(document.querySelectorAll<HTMLInputElement>("input"));
    expect(inputs.map((input) => input.value)).toEqual([
      "Neo", "First", "Second", "north", "south", "watch"
    ]);
    expect(inputs[5]?.checked).toBe(true);
    expect(Array.from(document.querySelectorAll("option")).map((option) => option.selected)).toEqual([
      false, true
    ]);
  });

  it("populates fields whose nested keys are not JavaScript identifiers", () => {
    document.body.innerHTML = `
      <form id="specialKeys">
        <input name="person.10" />
        <input name="person.1st" />
        <input name="person.é" />
        <input name="person.$id" />
      </form>
    `;

    objectToForm("specialKeys", {
      person: {
        "10": "ten",
        "1st": "first",
        "é": "accented",
        "$id": "dollar"
      }
    });

    expect(Array.from(document.querySelectorAll("input")).map((input) => input.value)).toEqual([
      "ten", "first", "accented", "dollar"
    ]);
  });

  it("populates text, checkbox, radio and select fields", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <input name="person.name.first" />
        <input type="checkbox" name="person.favFood[]" value="steak" />
        <input type="checkbox" name="person.favFood[]" value="pizza" />
        <input type="radio" name="person.gender" value="male" />
        <input type="radio" name="person.gender" value="female" />
        <select name="person.city">
          <option value="msk">Moscow</option>
          <option value="paris">Paris</option>
        </select>
      </form>
    `;

    objectToForm("testForm", {
      person: {
        name: { first: "Jane" },
        favFood: ["steak"],
        gender: "female",
        city: "paris",
      },
    });

    const firstName = document.querySelector(
      "input[name='person.name.first']"
    ) as HTMLInputElement;
    const steak = document.querySelector(
      "input[name='person.favFood[]'][value='steak']"
    ) as HTMLInputElement;
    const pizza = document.querySelector(
      "input[name='person.favFood[]'][value='pizza']"
    ) as HTMLInputElement;
    const female = document.querySelector(
      "input[name='person.gender'][value='female']"
    ) as HTMLInputElement;
    const city = document.querySelector(
      "select[name='person.city']"
    ) as HTMLSelectElement;

    expect(firstName.value).toBe("Jane");
    expect(steak.checked).toBe(true);
    expect(pizza.checked).toBe(false);
    expect(female.checked).toBe(true);
    expect(city.value).toBe("paris");
  });

  it("keeps compatibility wrapper", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <input name="foo.name.first" />
      </form>
    `;

    js2form("testForm", { foo: { name: { first: "Neo" } } });

    const input = document.querySelector(
      "input[name='foo.name.first']"
    ) as HTMLInputElement;
    expect(input.value).toBe("Neo");
  });

  it("supports nodeCallback by skipping default assignment when callback returns false", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <input name="person.name.first" />
      </form>
    `;

    objectToForm(
      "testForm",
      { person: { name: { first: "Jane" } } },
      {
        nodeCallback(node) {
          if (node instanceof HTMLInputElement && node.name === "person.name.first") {
            node.value = "from-callback";
            return false;
          }

          return null;
        }
      }
    );

    const input = document.querySelector(
      "input[name='person.name.first']"
    ) as HTMLInputElement;
    expect(input.value).toBe("from-callback");
  });

  it("populates multi-select values from arrays", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <select name="person.colors[]" multiple>
          <option value="red">red</option>
          <option value="blue">blue</option>
          <option value="green">green</option>
        </select>
      </form>
    `;

    objectToForm("testForm", {
      person: {
        colors: ["red", "blue"]
      }
    });

    const red = document.querySelector("option[value='red']") as HTMLOptionElement;
    const blue = document.querySelector("option[value='blue']") as HTMLOptionElement;
    const green = document.querySelector("option[value='green']") as HTMLOptionElement;

    expect(red.selected).toBe(true);
    expect(blue.selected).toBe(true);
    expect(green.selected).toBe(false);
  });

  it("clears existing values by default and preserves them when shouldClean is false", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <input name="person.name.first" value="Sam" />
        <input name="person.name.last" value="" />
        <input type="checkbox" name="person.favFood[]" value="steak" checked />
        <input type="checkbox" name="person.favFood[]" value="pizza" />
      </form>
    `;

    objectToForm("testForm", {
      person: {
        name: { last: "Vimes" },
        favFood: ["pizza"]
      }
    });

    const firstAfterClean = document.querySelector("input[name='person.name.first']") as HTMLInputElement;
    const lastAfterClean = document.querySelector("input[name='person.name.last']") as HTMLInputElement;
    const steakAfterClean = document.querySelector(
      "input[name='person.favFood[]'][value='steak']"
    ) as HTMLInputElement;
    const pizzaAfterClean = document.querySelector(
      "input[name='person.favFood[]'][value='pizza']"
    ) as HTMLInputElement;

    expect(firstAfterClean.value).toBe("");
    expect(lastAfterClean.value).toBe("Vimes");
    expect(steakAfterClean.checked).toBe(false);
    expect(pizzaAfterClean.checked).toBe(true);

    document.body.innerHTML = `
      <form id="testForm">
        <input name="person.name.first" value="Sam" />
        <input name="person.name.last" value="" />
        <input type="checkbox" name="person.favFood[]" value="steak" checked />
        <input type="checkbox" name="person.favFood[]" value="pizza" />
      </form>
    `;

    objectToForm(
      "testForm",
      {
        person: {
          name: { last: "Vimes" },
          favFood: ["pizza"]
        }
      },
      { shouldClean: false }
    );

    const firstPreserved = document.querySelector("input[name='person.name.first']") as HTMLInputElement;
    const lastPreserved = document.querySelector("input[name='person.name.last']") as HTMLInputElement;
    const steakPreserved = document.querySelector(
      "input[name='person.favFood[]'][value='steak']"
    ) as HTMLInputElement;
    const pizzaPreserved = document.querySelector(
      "input[name='person.favFood[]'][value='pizza']"
    ) as HTMLInputElement;

    expect(firstPreserved.value).toBe("Sam");
    expect(lastPreserved.value).toBe("Vimes");
    expect(steakPreserved.checked).toBe(true);
    expect(pizzaPreserved.checked).toBe(true);
  });

  it("populates nested table fields (issue #23 regression)", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <table>
          <tbody>
            <tr>
              <th>Phone</th>
              <td><input type="text" id="phone" name="phone" /></td>
            </tr>
            <tr>
              <th>Address</th>
              <td>
                <table id="addressInfo" class="condensed-table">
                  <tr>
                    <th>Street 1</th>
                    <td><input type="text" id="address.street1" name="address.street1" /></td>
                  </tr>
                  <tr>
                    <th>Street 2</th>
                    <td><input type="text" id="address.street2" name="address.street2" /></td>
                  </tr>
                  <tr>
                    <th>City</th>
                    <td><input type="text" id="address.city" name="address.city" /></td>
                  </tr>
                  <tr>
                    <th>State</th>
                    <td><input type="text" id="address.state" name="address.state" /></td>
                  </tr>
                  <tr>
                    <th>Zip</th>
                    <td><input type="text" id="address.zip" name="address.zip" /></td>
                  </tr>
                  <tr>
                    <th>Country</th>
                    <td><input type="text" id="address.country" name="address.country" /></td>
                  </tr>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </form>
    `;

    objectToForm("testForm", {
      phone: "555-0123",
      address: {
        street1: "123 Test St",
        street2: "Suite 5",
        city: "Portland",
        state: "OR",
        zip: "97201",
        country: "US"
      }
    });

    expect((document.querySelector("input[name='phone']") as HTMLInputElement).value).toBe("555-0123");
    expect((document.querySelector("input[name='address.street1']") as HTMLInputElement).value).toBe(
      "123 Test St"
    );
    expect((document.querySelector("input[name='address.street2']") as HTMLInputElement).value).toBe("Suite 5");
    expect((document.querySelector("input[name='address.city']") as HTMLInputElement).value).toBe("Portland");
    expect((document.querySelector("input[name='address.state']") as HTMLInputElement).value).toBe("OR");
    expect((document.querySelector("input[name='address.zip']") as HTMLInputElement).value).toBe("97201");
    expect((document.querySelector("input[name='address.country']") as HTMLInputElement).value).toBe("US");
  });

  it("supports id fallback and explicit document resolution", () => {
    const customDocument = document.implementation.createHTMLDocument("custom");
    customDocument.body.innerHTML = `
      <form id="testForm">
        <input id="person.name.first" name="" />
      </form>
    `;

    objectToForm(
      "testForm",
      {
        person: {
          name: {
            first: "Neo"
          }
        }
      },
      {
        useIdIfEmptyName: true,
        document: customDocument
      }
    );

    const input = customDocument.getElementById("person.name.first") as HTMLInputElement;
    expect(input.value).toBe("Neo");
  });

  it("handles literal name and id field names", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <input name="name" />
        <input name="id" />
      </form>
    `;

    objectToForm("testForm", {
      name: "Form Name",
      id: "form-id"
    });

    expect((document.querySelector("input[name='name']") as HTMLInputElement).value).toBe("Form Name");
    expect((document.querySelector("input[name='id']") as HTMLInputElement).value).toBe("form-id");
  });

  it("writes empty strings for null values instead of the literal null string", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <input name="person.nickname" value="existing" />
      </form>
    `;

    objectToForm("testForm", {
      person: {
        nickname: null
      }
    });

    expect((document.querySelector("input[name='person.nickname']") as HTMLInputElement).value).toBe("");
  });

  it("populates rails-style field names", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <input name="a[b][c]" />
      </form>
    `;

    objectToForm("testForm", {
      a: {
        b: {
          c: "value"
        }
      }
    });

    const input = document.querySelector("input[name='a[b][c]']") as HTMLInputElement;
    expect(input.value).toBe("value");
  });

  it("keeps sibling rails array object fields on the same synthetic index", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <input name="items[][title]" />
        <input name="items[][description]" />
      </form>
    `;

    objectToForm("testForm", {
      items: [
        {
          title: "First",
          description: "Desc"
        }
      ]
    });

    expect((document.querySelector("input[name='items[][title]']") as HTMLInputElement).value).toBe("First");
    expect((document.querySelector("input[name='items[][description]']") as HTMLInputElement).value).toBe(
      "Desc"
    );
  });
});

describe("low-level helpers", () => {
  it("preserves long unmatched field names without repeated scanning", () => {
    const form = document.createElement("form");
    const input = document.createElement("input");
    input.name = `filters${"[".repeat(100_000)}value`;
    form.append(input);
    const start = Date.now();
    const fields = mapFieldsByName(form, { shouldClean: false });
    const elapsed = Date.now() - start;

    expect(Object.keys(fields)).toEqual([input.name]);
    expect(elapsed).toBeLessThan(1000);
  });

  it("maps fields by normalized names", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <input type="checkbox" name="items[5].name" value="a" />
        <input type="checkbox" name="items[1].name" value="b" />
      </form>
    `;

    const fields = mapFieldsByName("testForm", { shouldClean: false });
    expect(Object.keys(fields)).toContain("items[0].name");
    expect(Object.keys(fields)).toContain("items[1].name");
  });

  it("flattens object data to path entries", () => {
    const entries = flattenDataForForm({ foo: { bar: ["a", "b"] } });

    expect(entries).toContainEqual({ key: "foo.bar[0]", value: "a" });
    expect(entries).toContainEqual({ key: "foo.bar[1]", value: "b" });
  });

  it("maps multi-select names without creating one key per option", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <select name="person.colors[]" multiple>
          <option value="red">red</option>
          <option value="blue">blue</option>
          <option value="green">green</option>
        </select>
      </form>
    `;

    const fields = mapFieldsByName("testForm", { shouldClean: false });
    expect(Object.keys(fields)).toContain("person.colors[]");
    expect(Object.keys(fields)).not.toContain("person.colors[1]");
    expect(Object.keys(fields)).not.toContain("person.colors[2]");
  });

  it("preserves literal suffixes around indexed bracket groups", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <input name="items[5]_id" value="alpha" />
      </form>
    `;

    const fields = mapFieldsByName("testForm", { shouldClean: false });
    expect(Object.keys(fields)).toContain("items[5]_id");
  });

  it("preserves unmatched bracket-heavy field names", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <input name="filters[[[[value" value="alpha" />
      </form>
    `;

    const fields = mapFieldsByName("testForm", { shouldClean: false });
    expect(Object.keys(fields)).toContain("filters[[[[value");
  });

  it("populates fields nested inside named non-field containers", () => {
    document.body.innerHTML = `
      <form id="testForm">
        <fieldset name="address">
          <input name="street" />
        </fieldset>
        <div id="wrapper"><input name="city" /></div>
      </form>
    `;

    objectToForm("testForm", { street: "Main St", city: "Paris" }, { useIdIfEmptyName: true });

    expect(document.querySelector<HTMLInputElement>("[name=street]")?.value).toBe("Main St");
    expect(document.querySelector<HTMLInputElement>("[name=city]")?.value).toBe("Paris");
    expect(Object.keys(mapFieldsByName("testForm", { shouldClean: false, useIdIfEmptyName: true }))).toEqual(
      expect.arrayContaining(["street", "city"])
    );
  });
});
