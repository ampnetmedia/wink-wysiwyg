import { expect, test } from "@playwright/test";
import { getHTML, openEditor, sendData } from "./helpers.js";

const withUpload = () => ({
  content: "<p>start</p>",
  onImageUpload: async (file: File) => {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return `https://img.test/${file.name}`;
  },
});

test("Mod+K links the selection, and the link can be removed", async ({ page }) => {
  const textbox = await openEditor(page, () => ({ content: "<p>site</p>" }));
  await textbox.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByLabel("Link address").fill("example.com");
  await page.keyboard.press("Enter");
  expect(await getHTML(page)).toBe('<p><a href="https://example.com">site</a></p>');
  await expect(textbox).toBeFocused();

  await page.getByRole("button", { name: "Link" }).click();
  await expect(page.getByLabel("Link address")).toHaveValue("https://example.com");
  await page.getByRole("button", { name: "Remove link" }).click();
  expect(await getHTML(page)).toBe("<p>site</p>");
});

test("a script link is refused", async ({ page }) => {
  const textbox = await openEditor(page, () => ({ content: "<p>site</p>" }));
  await textbox.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByLabel("Link address").fill("javascript:alert(1)");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toHaveText("That link address is not allowed.");
  expect(await getHTML(page)).toBe("<p>site</p>");
});

test("the link panel does not submit a form around the editor", async ({ page }) => {
  const textbox = await openEditor(page);
  await page.evaluate(() => {
    document.querySelector("#host-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      window.calls.push("submitted");
    });
  });
  await textbox.click();
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByLabel("Link address").fill("example.com");
  await page.keyboard.press("Enter");
  expect(await getHTML(page)).toContain('href="https://example.com"');
  expect(await page.evaluate(() => window.calls)).toEqual([]);
});

test("an image can be added by address and aligned", async ({ page }) => {
  await openEditor(page);
  await page.getByRole("button", { name: "Image" }).click();
  await page.getByLabel("Image address").fill("https://img.test/a.png");
  await page.getByLabel("Description for screen readers").fill("A cat");
  await page.getByRole("button", { name: "Add image" }).click();
  await page.evaluate(() => window.wink.editor.commands.setNodeSelection(0));
  await page.getByRole("button", { name: "Align center" }).click();
  expect(await getHTML(page)).toContain(
    '<img class="wink-image" src="https://img.test/a.png" alt="A cat" data-align="center">',
  );
});

test("a pasted image lands where it was pasted, even if typing continues", async ({ page }) => {
  const textbox = await openEditor(page, withUpload);
  await textbox.click();
  await page.keyboard.press("End");
  await sendData(page, "paste", { imageName: "cat.png" });
  await expect(page.getByRole("status")).toHaveText("Uploading image…");
  await page.evaluate(() => window.wink.editor.commands.insertContentAt(1, "new "));
  await expect(page.locator(".wink-image")).toHaveCount(1);
  await expect(page.getByRole("status")).toBeEmpty();
  expect(await getHTML(page)).toMatch(
    /^<p>new start<\/p><img [^>]*src="https:\/\/img\.test\/cat\.png"/,
  );
});

test("a dropped image is uploaded", async ({ page }) => {
  await openEditor(page, withUpload);
  await sendData(page, "drop", { imageName: "dog.png" });
  await expect(page.locator(".wink-image")).toHaveAttribute("src", /dog\.png$/);
});

test("without an uploader, a dropped file does not open in the browser", async ({ page }) => {
  await openEditor(page);
  expect(await sendData(page, "drop", { imageName: "dog.png" })).toBe(true);
  await expect(page.locator(".wink-image")).toHaveCount(0);
});

test("a failed upload is reported", async ({ page }) => {
  const textbox = await openEditor(page, () => ({
    onImageUpload: () => Promise.reject(new Error("full")),
  }));
  await textbox.click();
  await sendData(page, "paste", { imageName: "cat.png" });
  await expect(page.getByRole("status")).toHaveText("The image could not be uploaded.");
});
