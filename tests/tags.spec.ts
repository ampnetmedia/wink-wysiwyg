import { expect, test } from "@playwright/test";
import { getCalls, getHTML, openEditor } from "./helpers.js";

const withPeople = () => ({
  mentions: {
    suggest: async (query: string) =>
      [
        { handle: "ada", label: "Ada Lovelace" },
        { handle: "alan", label: "Alan Turing" },
      ].filter(({ handle }) => handle.startsWith(query)),
    onClick: (handle: string) => void window.calls.push(handle),
  },
});

test("a mention can be picked with the keyboard", async ({ page }) => {
  const textbox = await openEditor(page, withPeople);
  await textbox.click();
  await page.keyboard.type("hi @a");
  const list = page.getByRole("listbox");
  await expect(list.getByRole("option")).toHaveCount(2);
  await page.keyboard.press("ArrowDown");
  const selected = list.getByRole("option", { selected: true });
  await expect(selected).toContainText("Alan Turing");
  await expect(textbox).toHaveAttribute(
    "aria-activedescendant",
    (await selected.getAttribute("id")) ?? "missing",
  );
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(textbox).not.toHaveAttribute("aria-activedescendant");
  await page.keyboard.type("bye");
  expect(await getHTML(page)).toBe(
    '<p>hi <span class="wink-mention" data-handle="alan">@alan</span> bye</p>',
  );
});

test("a mention can be picked with the mouse, and clicked later", async ({ page }) => {
  const textbox = await openEditor(page, withPeople);
  await textbox.click();
  await page.keyboard.type("@");
  await page.getByRole("option", { name: "Ada" }).click();
  await expect(textbox).toBeFocused();
  await page.locator(".wink-mention").click();
  expect(await getCalls(page)).toEqual(["ada"]);
});

test("the list opens by the cursor, far down a long page", async ({ page }) => {
  const textbox = await openEditor(page, withPeople);
  await page.evaluate(() => {
    document.body.style.paddingBlock = "3000px";
    // Record every place the list is shown, including for a single frame.
    const record = () => {
      const list = document.querySelector<HTMLElement>(".wink-suggestions");
      if (list && getComputedStyle(list).visibility === "visible") {
        window.calls.push(Math.round(list.getBoundingClientRect().top));
      }
      requestAnimationFrame(record);
    };
    record();
  });
  await textbox.click();
  const scrollBefore = await page.evaluate(() => window.scrollY);
  await page.keyboard.type("hi @al");
  await expect(page.getByRole("listbox").getByRole("option")).toHaveCount(1);
  await expect(page.getByRole("listbox")).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
  expect(new Set(await getCalls(page)).size).toBe(1);
});

test("the arrow keys scroll a long list to the selected person", async ({ page }) => {
  const textbox = await openEditor(page, () => ({
    mentions: {
      suggest: () => Array.from({ length: 30 }, (_, index) => ({ handle: `person${index}` })),
    },
  }));
  await textbox.click();
  await page.keyboard.type("@");
  const selected = page.getByRole("listbox").getByRole("option", { selected: true });
  await expect(selected).toHaveText("@person0");
  await page.keyboard.press("ArrowUp");
  await expect(selected).toHaveText("@person29");
  await expect(selected).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("ArrowDown");
  await expect(selected).toHaveText("@person0");
  await expect(selected).toBeInViewport({ ratio: 1 });
});

test("a mention can be clicked while the cursor is in it", async ({ page }) => {
  await openEditor(page, () => ({
    content: "<p>hi @ada</p>",
    mentions: {
      suggest: () => [{ handle: "ada" }],
      onClick: (handle) => void window.calls.push(handle),
    },
  }));
  await page.evaluate(() => window.wink.editor.commands.focus("end"));
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.locator(".wink-mention").click();
  expect(await getCalls(page)).toEqual(["ada"]);
});

test("picking a person inside a mention replaces all of it", async ({ page }) => {
  await openEditor(page, () => ({
    content: "<p>ask @ada-b. Thanks</p>",
    mentions: { suggest: () => [{ handle: "alan" }] },
  }));
  // Between "@a" and "da-b".
  await page.evaluate(() => window.wink.editor.commands.focus(7));
  await page.getByRole("option", { name: "alan" }).click();
  await expect(page.getByRole("textbox")).toHaveText("ask @alan . Thanks");
});

test("Escape closes the list and keeps the text", async ({ page }) => {
  const textbox = await openEditor(page, withPeople);
  await textbox.click();
  await page.keyboard.type("@a");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(textbox).toHaveText("@a");
});

test("a failed lookup leaves the editor usable", async ({ page }) => {
  const textbox = await openEditor(page, () => ({
    mentions: { suggest: () => Promise.reject(new Error("offline")) },
  }));
  await textbox.click();
  await page.keyboard.type("@ada hello");
  await expect(textbox).toHaveText("@ada hello");
});

test("emails, rankings and code are not tags", async ({ page }) => {
  await openEditor(page, () => ({
    mentions: true,
    hashtags: true,
    content:
      "<p>me@example.com is #1 <code>@x #y</code></p><pre><code>@z #w</code></pre>",
  }));
  await expect(page.locator(".wink-mention, .wink-hashtag")).toHaveCount(0);
  await page.evaluate(() => window.wink.editor.commands.insertContentAt(1, "x "));
  await expect(page.locator(".wink-mention, .wink-hashtag")).toHaveCount(0);
});

test("tags may use any alphabet and leave out closing punctuation", async ({ page }) => {
  await openEditor(page, () => ({
    mentions: true,
    hashtags: true,
    content: "<p>(@josé.p). #café-time!</p>",
  }));
  await expect(page.locator(".wink-mention")).toHaveText("@josé.p");
  await expect(page.locator(".wink-hashtag")).toHaveText("#café-time");
});

test("content saved by Wink 0.2 still opens", async ({ page }) => {
  await openEditor(page, () => ({
    mentions: true,
    content:
      '<p>hi <span class="wink-mention" data-mention="true" data-handle="ada" style="color:red">@ada</span></p>',
  }));
  expect(await getHTML(page)).toBe(
    '<p>hi <span class="wink-mention" data-handle="ada">@ada</span></p>',
  );
});
