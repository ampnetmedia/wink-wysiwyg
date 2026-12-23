import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { WinkEditor } from "@ampnet/wink-wysiwyg/react";

test("the React component is controlled by its value", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/demo/react/");
  const textbox = page.getByRole("textbox");
  const output = page.getByTestId("output");
  await expect(textbox).toHaveCount(1);

  await textbox.click();
  await page.keyboard.press("End");
  await page.keyboard.type(" More @ada text");
  await expect(output).toContainText('data-handle="ada">@ada</span> text</p>');

  await page.getByRole("button", { name: "Clear" }).click();
  await expect(textbox).toHaveText("");
  await expect(output).toBeEmpty();

  await page.getByRole("button", { name: "Lock", exact: true }).click();
  await expect(textbox).toHaveAttribute("contenteditable", "false");
  expect(errors).toEqual([]);
});

test("the React component renders on a server", () => {
  const html = renderToString(
    createElement(WinkEditor, { value: "<p>Hi</p>", className: "box" }),
  );
  expect(html).toBe('<div class="box"></div>');
});
