/**
 * Tell wink.css how far the visible area has moved down the page.
 *
 * When an iPhone shows its keyboard, it slides the page up without scrolling it.
 * "position: sticky" does not notice, so the toolbar would go out of view.
 * Returns a function that stops following.
 */
export function followVisibleArea(root: HTMLElement): () => void {
  const viewport = window.visualViewport;
  if (!viewport) return () => {};

  const update = () => {
    root.style.setProperty("--_visible-top", `${Math.max(0, viewport.offsetTop)}px`);
  };
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  update();
  return () => {
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
  };
}
