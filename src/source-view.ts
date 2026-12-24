import { createElement } from "./dom.js";

export interface SourceView {
  readonly isOpen: boolean;
  /** The text as edited so far. */
  value: string;
  setEditable(editable: boolean): void;
  focus(): void;
  toggle(): void;
}

export interface SourceViewConfig {
  label: string;
  read: () => string;
  /** Called on closing, if the text was edited. */
  apply: (text: string) => void;
  onInput: () => void;
  onToggle: () => void;
}

/** Shows the stored text in a plain text box, in place of the editor. */
export function createSourceView(root: HTMLElement, config: SourceViewConfig): SourceView {
  const textarea = createElement("textarea", "wink-source", {
    "aria-label": config.label,
    spellcheck: "false",
  });
  textarea.hidden = true;
  let original = "";
  // A text box changes some line breaks, so compare with what it holds.
  let shown = "";

  function show(text: string) {
    original = text;
    textarea.value = text;
    shown = textarea.value;
  }

  textarea.addEventListener("input", config.onInput);
  root.querySelector(".wink-content")?.after(textarea);

  return {
    get isOpen() {
      return !textarea.hidden;
    },
    get value() {
      return textarea.value === shown ? original : textarea.value;
    },
    set value(text) {
      show(text);
    },
    setEditable(editable) {
      textarea.readOnly = !editable;
    },
    focus() {
      textarea.focus();
    },
    toggle() {
      const isOpening = textarea.hidden;
      if (isOpening) show(config.read());
      else if (textarea.value !== shown) config.apply(textarea.value);
      textarea.hidden = !isOpening;
      root.dataset.view = isOpening ? "source" : "editor";
      config.onToggle();
      if (isOpening) {
        // Start at the top. Browsers put the cursor at the end.
        textarea.setSelectionRange(0, 0);
        textarea.scrollTop = 0;
      }
    },
  };
}
