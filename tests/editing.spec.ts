import { expect, test } from "@playwright/test";
import { getCalls, getHTML, openEditor, sendData } from "./helpers.js";

for (const [key, tag] of [
  ["b", "strong"],
  ["i", "em"],
  ["u", "u"],
]) {
  test(`Mod+${key} turns ${tag} on, then off`, async ({ page }) => {
    const textbox = await openEditor(page, () => ({ content: "<p>Hello</p>" }));
    await textbox.click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press(`ControlOrMeta+${key}`);
    expect(await getHTML(page)).toBe(`<p><${tag}>Hello</${tag}></p>`);
    await page.keyboard.press(`ControlOrMeta+${key}`);
    expect(await getHTML(page)).toBe("<p>Hello</p>");
  });
}

test("undo and redo work after a mention and a hashtag", async ({ page }) => {
  const textbox = await openEditor(page, () => ({ mentions: true, hashtags: true }));
  await textbox.click();
  await page.keyboard.type("hey @ada #math");
  expect(await getHTML(page)).toBe(
    '<p>hey <span class="wink-mention" data-handle="ada">@ada</span> ' +
      '<span class="wink-hashtag" data-tag="math">#math</span></p>',
  );
  const typed = await getHTML(page);
  for (let press = 0; press < 5; press += 1) {
    await page.keyboard.press("ControlOrMeta+z");
  }
  expect(await getHTML(page)).toBe("");
  for (let press = 0; press < 5; press += 1) {
    await page.keyboard.press("ControlOrMeta+Shift+z");
  }
  expect(await getHTML(page)).toBe(typed);
});

test("pasted HTML lands once, without scripts", async ({ page }) => {
  const textbox = await openEditor(page);
  await textbox.click();
  await sendData(page, "paste", {
    html: '<p onclick="x()">One <b>bold</b><script>x()</script></p>',
    text: "One bold",
  });
  expect(await getHTML(page)).toBe("<p>One <strong>bold</strong></p>");
});

test("Word content lands once", async ({ page }) => {
  const textbox = await openEditor(page);
  await textbox.click();
  await sendData(page, "paste", {
    html: '<p class="MsoNormal" style="mso-pagination:none">Report<o:p></o:p></p>',
    text: "Report",
  });
  expect(await getHTML(page)).toBe("<p>Report</p>");
});

test("copying gives valid HTML", async ({ page }) => {
  const textbox = await openEditor(page, () => ({
    content: "<p>Hello <strong>bold</strong> world</p>",
  }));
  await textbox.click();
  await page.keyboard.press("ControlOrMeta+a");
  const html = await page.evaluate(() => {
    const clipboardData = new DataTransfer();
    const event = new ClipboardEvent("copy", { bubbles: true, cancelable: true });
    // Firefox ignores the clipboardData passed to the constructor.
    Object.defineProperty(event, "clipboardData", { value: clipboardData });
    window.wink.editor.view.dom.dispatchEvent(event);
    return clipboardData.getData("text/html");
  });
  expect(html).toContain("Hello <strong>bold</strong> world</p>");
});

test("onChange reports edits, and an empty editor is an empty string", async ({ page }) => {
  const textbox = await openEditor(page, () => ({
    onChange: (html) => window.calls.push(html),
  }));
  await page.evaluate(() => window.wink.setContent("<p>quiet</p>"));
  expect(await getCalls(page)).toEqual([]);
  await textbox.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
  await page.keyboard.type("a");
  expect(await getCalls(page)).toEqual(["", "<p>a</p>"]);
});
