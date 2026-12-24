/** Create an element with a class name and attributes. */
export function createElement<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  className: string,
  attributes: Record<string, string> = {},
): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag);
  element.className = className;
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  return element;
}

let lastId = 0;

/** An id that is unique on the page, for linking labels and lists. */
export function uniqueId(prefix: string): string {
  lastId += 1;
  return `wink-${prefix}-${lastId}`;
}
