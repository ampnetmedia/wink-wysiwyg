import { expect, type Page, test } from "@playwright/test";
import { getCalls, getValue, openEditor, sendData } from "./helpers.js";

/** Load Markdown as the site would, and return what Wink gives back. */
async function load(page: Page, markdown: string): Promise<string> {
  await page.evaluate((text) => window.wink.setContent(text), markdown);
  return getValue(page);
}

/** Put the cursor at the end of some text. */
async function placeCursorAfter(page: Page, text: string) {
  await page.evaluate((text) => {
    const { editor } = window.wink;
    editor.state.doc.descendants((node, position) => {
      const index = node.text?.indexOf(text) ?? -1;
      if (index >= 0) editor.commands.setTextSelection(position + index + text.length);
    });
    editor.view.focus();
  }, text);
}

const locked = ".wink-locked";

/** Everything a real article might hold. Only some of it can be edited in Wink. */
const article = `---
title: Not a heading
---

# Title
Text right under it, with _this_ and __that__ and a [link][docs].



* star one
* star two
    1. deep

- [ ] todo
- [x] done

| Name | Count |
|:--|--:|
| \`a|b\` | 1 |
| c \\| d | 2 |

![Photo](https://example.com/a.png)

*A caption.*

\`\`\`ts
const a = "1";


const b = 2;
\`\`\`

<iframe src="https://example.com/embed"></iframe>

<details><summary>More</summary>

Inside &copy; 2026

</details>

<!-- a note -->

Text[^1] with <kbd>Esc</kbd>.

[^1]: A footnote.

[docs]: https://example.com/docs "Docs"
`;

test("an article comes back exactly as it was, without calling onChange", async ({ page }) => {
  await openEditor(page, () => ({
    format: "markdown",
    mentions: true,
    hashtags: true,
    onChange: (value) => window.calls.push(value),
  }));
  expect(await load(page, article)).toBe(article);
  expect(await load(page, article.replaceAll("\n", "\r\n"))).toBe(
    article.replaceAll("\n", "\r\n"),
  );
  expect(await load(page, "")).toBe("");
  expect(await getCalls(page)).toEqual([]);
});

test("an edit changes only the block that was edited", async ({ page }) => {
  await openEditor(page, () => ({
    format: "markdown",
    mentions: true,
    onChange: (value) => window.calls.push(value),
  }));
  await load(page, article.replace("Text right", "Hi @ada, text right"));
  await placeCursorAfter(page, "A caption.");
  await page.keyboard.type(" New");

  const expected = article
    .replace("Text right", "Hi @ada, text right")
    .replace("*A caption.*", "*A caption. New*");
  expect(await getValue(page)).toBe(expected);
  expect((await getCalls(page)).at(-1)).toBe(expected);

  for (let press = 0; press < 3; press += 1) {
    await page.keyboard.press("ControlOrMeta+z");
  }
  expect(await getValue(page)).toBe(
    article.replace("Text right", "Hi @ada, text right"),
  );
});

test("tables, checklists and loose lists can be edited", async ({ page }) => {
  await openEditor(page, () => ({ format: "markdown" }));
  await load(page, "| A | B |\n|---|--:|\n| 1 | 2 |\n\n- [ ] todo\n\nText\n\n- one\n\n- two");
  await expect(page.locator(locked)).toHaveCount(0);

  await placeCursorAfter(page, "1");
  await page.keyboard.type(" | x");
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("y");
  await page.getByRole("checkbox").click();
  expect(await getValue(page)).toBe(
    [
      "| A           | B   |",
      "| ----------- | ---: |",
      "| 1 \\| x<br>y | 2   |",
      "",
      "- [x] todo",
      "",
      "Text",
      "",
      "- one",
      "",
      "- two",
    ].join("\n"),
  );
});

test("content Wink cannot edit is shown as a locked block", async ({ page }) => {
  await openEditor(page, () => ({ format: "markdown" }));
  await load(page, 'Before\n\n<iframe src="https://example.com"></iframe>\n\nAfter');
  await expect(page.locator(locked)).toHaveText('<iframe src="https://example.com"></iframe>');
  await expect(page.locator("iframe")).toHaveCount(0);

  await page.locator(locked).click();
  await page.keyboard.press("Backspace");
  expect(await getValue(page)).toBe("Before\n\nAfter");
  await page.keyboard.press("ControlOrMeta+z");
  expect(await getValue(page)).toContain("<iframe");
});

test("Undo never removes what the site loaded", async ({ page }) => {
  for (const format of ["markdown", "html"] as const) {
    await openEditor(page, format === "html" ? () => ({}) : () => ({ format: "markdown" }));
    const text = await load(page, format === "html" ? "<p>Saved</p>" : "Saved");
    await placeCursorAfter(page, "Saved");
    await page.keyboard.type("!");
    await page.keyboard.press("ControlOrMeta+z");
    await page.keyboard.press("ControlOrMeta+z");
    expect(await getValue(page)).toBe(text);
  }
});

test("typed text is saved as text, not as Markdown", async ({ page }) => {
  const textbox = await openEditor(page, () => ({ format: "markdown" }));
  const lines = ["1986. A year", "- 5 degrees", "# 1 pick", "===", "a * b * c <b> &copy;"];
  // Insert the text directly, because typing "- " starts a list on purpose.
  await page.evaluate((lines) => {
    window.wink.editor.commands.insertContent({
      type: "paragraph",
      content: lines.flatMap((text, index) => [
        ...(index ? [{ type: "hardBreak" }] : []),
        { type: "text", text },
      ]),
    });
  }, lines);
  const saved = await getValue(page);
  await load(page, "");
  await load(page, saved);
  await expect(page.locator(locked)).toHaveCount(0);
  await expect(textbox.locator("p").first()).toHaveText(lines.join(""));
  await expect(textbox.locator("li, h1, h2, b")).toHaveCount(0);
});

test("bold with a space at its edge, and odd image addresses, survive", async ({ page }) => {
  await openEditor(page, () => ({ format: "markdown" }));
  const saved = await page.evaluate(() => {
    window.wink.editor.commands.insertContent([
      {
        type: "paragraph",
        content: [
          { type: "text", text: "very ", marks: [{ type: "bold" }] },
          { type: "text", text: "good" },
        ],
      },
      { type: "image", attrs: { src: "/my photo (1).png", alt: "a [b]" } },
    ]);
    return window.wink.getValue();
  });
  expect(saved).toContain("**very** good");
  await load(page, "");
  await load(page, saved);
  await expect(page.locator(locked)).toHaveCount(0);
  await expect(page.locator(".wink-image")).toHaveAttribute("alt", "a [b]");
  await expect(page.locator(".wink-image")).toHaveAttribute("src", "/my photo (1).png");
});

test("code and links inside bold text can be edited", async ({ page }) => {
  await openEditor(page, () => ({ format: "markdown" }));
  const text = "**`a.ts`**, **[bold](/a)** and [see `b.ts`](https://example.com) end";
  await load(page, `${text}\n\nNext`);
  await expect(page.locator(locked)).toHaveCount(0);
  await placeCursorAfter(page, "end");
  await page.keyboard.type("s");
  expect(await getValue(page)).toBe(
    "**`a.ts`**, [**bold**](/a) and [see `b.ts`](https://example.com) ends\n\nNext",
  );
});

test("the toolbar leaves out what Markdown cannot store", async ({ page }) => {
  await openEditor(page, () => ({ format: "markdown" }));
  await expect(page.getByRole("button", { name: "Bold" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Underline" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Align/ })).toHaveCount(0);

  await page.getByRole("textbox").click();
  await sendData(page, "paste", {
    html: '<p style="text-align:center"><u>Plain</u></p>',
    text: "Plain",
  });
  expect(await getValue(page)).toBe("Plain");
});

test("table buttons show while the cursor is in a table", async ({ page }) => {
  const textbox = await openEditor(page, () => ({ format: "markdown" }));
  const tools = page.getByRole("toolbar", { name: "Table" });
  await textbox.click();
  await expect(tools).toBeHidden();
  await page.getByRole("button", { name: "Table", exact: true }).click();
  await expect(tools).toBeVisible();
  await page.keyboard.type("Name");
  await tools.getByRole("button", { name: "Delete column" }).click();
  await tools.getByRole("button", { name: "Add row" }).click();
  await expect(page.getByRole("row")).toHaveCount(4);
  await expect(page.getByRole("columnheader")).toHaveCount(2);
  await tools.getByRole("button", { name: "Delete table" }).click();
  await expect(tools).toBeHidden();
  expect(await getValue(page)).toBe("");
});

test("the source view edits the Markdown itself", async ({ page }) => {
  await openEditor(page, () => ({
    format: "markdown",
    content: "Hello\n\n<video></video>\n",
    onChange: (value) => window.calls.push(value),
  }));
  const button = page.getByRole("button", { name: "Source" });
  const source = page.getByRole("textbox", { name: "Markdown source" });

  await button.click();
  await expect(source).toBeFocused();
  await expect(source).toHaveValue("Hello\n\n<video></video>\n");
  expect(await source.evaluate((box: HTMLTextAreaElement) => box.selectionStart)).toBe(0);
  await expect(page.getByRole("button", { name: "Bold" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  await button.click();
  expect(await getCalls(page)).toEqual([]);

  await button.click();
  await source.fill("* Hello\n\n<audio></audio>");
  expect(await getValue(page)).toBe("* Hello\n\n<audio></audio>");
  await button.click();
  await expect(source).toBeHidden();
  await expect(page.getByRole("listitem").filter({ hasText: "Hello" })).toBeVisible();
  expect(await getValue(page)).toBe("* Hello\n\n<audio></audio>");
  expect((await getCalls(page)).at(-1)).toBe("* Hello\n\n<audio></audio>");

  await expect(page.getByRole("textbox", { name: "Rich text editor" })).toBeFocused();
  await page.keyboard.press("ControlOrMeta+z");
  expect(await getValue(page)).toContain("<video></video>");
});

test("the source view follows setContent and setEditable", async ({ page }) => {
  await openEditor(page, () => ({ format: "markdown", content: "One" }));
  await page.getByRole("button", { name: "Source" }).click();
  await page.evaluate(() => {
    window.wink.setContent("Two");
    window.wink.setEditable(false);
  });
  const source = page.getByRole("textbox", { name: "Markdown source" });
  await expect(source).toHaveValue("Two");
  await expect(source).not.toBeEditable();
});

test("HTML mode keeps tables and checklists, and has a source view", async ({ page }) => {
  await openEditor(page, () => ({
    content: "<table><tbody><tr><td><p>Cell</p></td></tr></tbody></table><p>End</p>",
  }));
  expect(await page.evaluate(() => window.wink.getHTML())).toContain("<td");
  await page.getByRole("button", { name: "Source" }).click();
  await page
    .getByRole("textbox", { name: "HTML source" })
    .fill('<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Ok</p></li></ul>');
  await page.getByRole("button", { name: "Source" }).click();
  await expect(page.getByRole("checkbox")).toBeChecked();
});
