import type { SuggestionKeyDownProps, SuggestionProps } from "@tiptap/suggestion";
import { createElement, uniqueId } from "../dom.js";
import type { MentionSuggestion } from "./mentions.js";

type Props = SuggestionProps<MentionSuggestion, MentionSuggestion>;

/** The list of people under the cursor. Focus stays in the editor throughout. */
export function createSuggestionList() {
  const list = createElement("div", "wink-suggestions", {
    id: uniqueId("suggestions"),
    role: "listbox",
    "aria-label": "Mention suggestions",
  });
  let props: Props;
  let activeIndex = 0;
  let unmount: (() => void) | undefined;

  function setActive(index: number) {
    activeIndex = index;
    [...list.children].forEach((option, optionIndex) => {
      option.setAttribute("aria-selected", String(optionIndex === index));
    });
    const active = list.children[index];
    if (active) scrollListTo(active);

    const textbox = props.editor.view.dom;
    if (active) {
      textbox.setAttribute("aria-controls", list.id);
      textbox.setAttribute("aria-activedescendant", active.id);
    } else {
      clearTextboxLinks();
    }
  }

  /** Unlike scrollIntoView, this never moves the page. The list may not be in place yet. */
  function scrollListTo(option: Element) {
    const { top, bottom } = option.getBoundingClientRect();
    const visibleTop = list.getBoundingClientRect().top + list.clientTop;
    const visibleBottom = visibleTop + list.clientHeight;
    if (top < visibleTop) list.scrollTop -= visibleTop - top;
    else if (bottom > visibleBottom) list.scrollTop += bottom - visibleBottom;
  }

  function clearTextboxLinks() {
    if (props.editor.isDestroyed) return;
    props.editor.view.dom.removeAttribute("aria-controls");
    props.editor.view.dom.removeAttribute("aria-activedescendant");
  }

  function createOption(item: MentionSuggestion, index: number) {
    const option = createElement("div", "wink-suggestion", {
      id: `${list.id}-${index}`,
      role: "option",
    });
    const handle = createElement("span", "wink-suggestion-handle");
    handle.textContent = `@${item.handle}`;
    option.append(handle);
    if (item.label) {
      const label = createElement("span", "wink-suggestion-label");
      label.textContent = item.label;
      option.append(label);
    }
    option.addEventListener("click", () => props.command(item));
    return option;
  }

  function update(nextProps: Props) {
    props = nextProps;
    list.replaceChildren(...props.items.map(createOption));
    setActive(0);
  }

  // Keep the cursor in the editor when an option is pressed.
  list.addEventListener("mousedown", (event) => event.preventDefault());

  return {
    onStart(startProps: Props) {
      update(startProps);
      unmount = startProps.mount(list);
    },
    onUpdate: update,
    onKeyDown({ event }: SuggestionKeyDownProps): boolean {
      const count = props.items.length;
      if (count === 0) return false;
      switch (event.key) {
        case "ArrowDown":
          setActive((activeIndex + 1) % count);
          return true;
        case "ArrowUp":
          setActive((activeIndex - 1 + count) % count);
          return true;
        case "Enter":
        case "Tab":
          props.command(props.items[activeIndex]);
          return true;
        default:
          return false;
      }
    },
    onExit() {
      clearTextboxLinks();
      unmount?.();
    },
  };
}
