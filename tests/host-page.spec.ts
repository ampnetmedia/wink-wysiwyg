import { expect, test } from "@playwright/test";
import { getHTML, openEditor } from "./helpers.js";

test("the page around the editor keeps its own styles", async ({ page }) => {
  await openEditor(page);
  await expect(page.getByRole("heading", { name: "Host heading" })).toHaveCSS(
    "font-size",
    "32px",
  );
  await expect(page.locator("body > ul")).toHaveCSS("list-style-type", "disc");
  expect(await page.locator("style").count()).toBe(0);
});

test("the dark theme changes colors", async ({ page }) => {
  await openEditor(page, () => ({ theme: "dark" }));
  await expect(page.locator(".wink")).toHaveCSS("background-color", "rgb(24, 25, 28)");
  await page.evaluate(() => window.wink.setTheme("light"));
  await expect(page.locator(".wink")).toHaveCSS("background-color", "rgb(255, 255, 255)");
});

test("the toolbar is one Tab stop with arrow keys", async ({ page }) => {
  await openEditor(page, () => ({ toolbar: ["heading", "bold", "|", "undo"] }));
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Text style")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: "Bold" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(page.getByRole("button", { name: "Undo" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox")).toBeFocused();
});

test("buttons show what is active, and headings can be chosen", async ({ page }) => {
  const textbox = await openEditor(page, () => ({ content: "<p>Title</p>" }));
  await textbox.click();
  await page.getByLabel("Text style").selectOption("Heading 2");
  expect(await getHTML(page)).toBe("<h2>Title</h2>");
  await page.keyboard.press("ControlOrMeta+a");
  const bold = page.getByRole("button", { name: "Bold" });
  await expect(bold).toHaveAttribute("aria-pressed", "false");
  await bold.click();
  await expect(bold).toHaveAttribute("aria-pressed", "true");
});

test("a site can add its own button", async ({ page }) => {
  await openEditor(page, () => ({
    toolbar: [
      { label: "Sign", run: (wink) => wink.editor.commands.insertContent("Adam") },
    ],
  }));
  await page.getByRole("button", { name: "Sign" }).click();
  expect(await getHTML(page)).toBe("<p>Adam</p>");
});

test("Tiptap's Markdown extension reads and writes Markdown", async ({ page }) => {
  await openEditor(page, () => ({ mentions: true, extensions: [window.Markdown] }));
  const markdown = await page.evaluate(() => {
    const { editor } = window.wink;
    editor.commands.setContent(
      "## Plan\n\n- **one** for @ada\n- [two](https://example.com)",
      { contentType: "markdown" },
    );
    return editor.getMarkdown();
  });
  expect(await getHTML(page)).toContain("<li><p><strong>one</strong> for ");
  expect(markdown.trim()).toBe(
    "## Plan\n\n- **one** for @ada\n- [two](https://example.com)",
  );
});

test("the single-file build works on a page without a bundler", async ({ page }) => {
  await page.goto("/demo/");
  await page.getByRole("textbox").click();
  await page.keyboard.press("End");
  await page.keyboard.type(" Works #great");
  await expect(page.locator("#output")).toContainText('data-tag="great"');
});

test("locking hides the tools, and destroy leaves nothing behind", async ({ page }) => {
  const textbox = await openEditor(page, () => ({ content: "<p>Hi</p>" }));
  await page.evaluate(() => window.wink.setEditable(false));
  await expect(page.getByRole("toolbar")).toBeHidden();
  await expect(textbox).toHaveAttribute("contenteditable", "false");
  await page.evaluate(() => window.wink.destroy());
  await expect(page.locator("#editor")).toBeEmpty();
});
