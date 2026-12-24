import { expect, test } from "@playwright/test";
import { openEditor } from "./helpers.js";

test.use({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });

test("the toolbar is one row that scrolls, with buttons big enough to tap", async ({
  page,
}) => {
  await openEditor(page);
  const toolbar = page.getByRole("toolbar", { name: "Formatting" });
  const bold = page.getByRole("button", { name: "Bold" });
  expect((await toolbar.boundingBox())?.height).toBeLessThan(65);
  const size = await bold.boundingBox();
  expect(Math.round(size?.width ?? 0)).toBeGreaterThanOrEqual(44);
  expect(Math.round(size?.height ?? 0)).toBeGreaterThanOrEqual(44);

  const source = page.getByRole("button", { name: "Source" });
  await expect(source).not.toBeInViewport();
  await source.tap();
  await expect(page.getByRole("textbox", { name: "HTML source" })).toBeVisible();
  // The page itself must not scroll sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test("the tools follow the visible area when a keyboard moves it", async ({ page }) => {
  await openEditor(page, () => ({ content: "<p>Line</p>".repeat(80) }));
  // Only a real iPhone slides the page like this, so pretend.
  const toolbarTop = await page.evaluate(() => {
    window.scrollTo(0, 800);
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, "offsetTop", { value: 200, configurable: true });
    viewport.dispatchEvent(new Event("scroll"));
    return document.querySelector(".wink-toolbar")!.getBoundingClientRect().top;
  });
  expect(Math.round(toolbarTop)).toBe(200);
});

test("the tools stay in view in a long article", async ({ page }) => {
  const textbox = await openEditor(page, () => ({
    content: "<p>Line</p>".repeat(80) + "<table><tr><td>Cell</td></tr></table>",
  }));
  await textbox.getByText("Cell").tap();
  await expect(page.getByRole("toolbar", { name: "Formatting" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("toolbar", { name: "Table" })).toBeInViewport({ ratio: 1 });

  await page.getByRole("button", { name: "Link", exact: true }).tap();
  const scrolled = await page.evaluate(() => window.scrollY);
  expect(scrolled).toBeGreaterThan(500);
  await expect(page.getByRole("textbox", { name: "Link address" })).toBeInViewport({ ratio: 1 });
});
