import { expect, type Page } from "@playwright/test";
import type { createWink, Wink, WinkOptions } from "../src/index.js";

declare global {
  interface Window {
    createWink: typeof createWink;
    wink: Wink;
    /** Whatever a test wants to record from callbacks. */
    calls: unknown[];
  }
}

/** Open the host page and start Wink. `getOptions` runs in the browser. */
export async function openEditor(
  page: Page,
  getOptions: () => WinkOptions = () => ({}),
) {
  await page.goto("/tests/host-page.html");
  await page.waitForFunction(() => Boolean(window.createWink));
  await page.evaluate(`
    window.calls = [];
    window.wink = window.createWink(document.querySelector("#editor"), (${getOptions})());
  `);
  const textbox = page.getByRole("textbox", { name: "Rich text editor" });
  await expect(textbox).toBeVisible();
  return textbox;
}

export function getHTML(page: Page): Promise<string> {
  return page.evaluate(() => window.wink.getHTML());
}

export function getValue(page: Page): Promise<string> {
  return page.evaluate(() => window.wink.getValue());
}

export function getCalls(page: Page): Promise<unknown[]> {
  return page.evaluate(() => window.calls);
}

/** Send a paste or drop event that carries the given data. */
export function sendData(
  page: Page,
  type: "paste" | "drop",
  data: { html?: string; text?: string; imageName?: string },
) {
  return page.evaluate(
    ({ type, data }) => {
      const transfer = new DataTransfer();
      if (data.html) transfer.setData("text/html", data.html);
      if (data.text) transfer.setData("text/plain", data.text);
      if (data.imageName) {
        transfer.items.add(new File(["x"], data.imageName, { type: "image/png" }));
      }
      const target = window.wink.editor.view.dom;
      const { left, top } = target.getBoundingClientRect();
      const event =
        type === "paste"
          ? new ClipboardEvent("paste", {
              clipboardData: transfer,
              bubbles: true,
              cancelable: true,
            })
          : new DragEvent("drop", {
              dataTransfer: transfer,
              clientX: left + 20,
              clientY: top + 20,
              bubbles: true,
              cancelable: true,
            });
      // Firefox ignores the clipboardData passed to the constructor.
      if (type === "paste") Object.defineProperty(event, "clipboardData", { value: transfer });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    },
    { type, data },
  );
}
