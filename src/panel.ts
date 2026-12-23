import { createElement, uniqueId } from "./dom.js";

export interface PanelField {
  label: string;
  value?: string;
  placeholder?: string;
  inputMode?: "url" | "text";
}

export interface PanelConfig {
  title: string;
  fields: PanelField[];
  submitLabel: string;
  /** Receives the field values in order. Return an error message to keep the panel open. */
  onSubmit: (values: string[]) => string | void;
  /** Extra buttons, such as "Remove link". The panel closes after `run`. */
  actions?: { label: string; run: () => void }[];
}

export interface Panel {
  open(config: PanelConfig): void;
  close(): void;
}

/**
 * A small form under the toolbar, used for links and images.
 *
 * It is not a <form> because Wink often sits inside one, and forms cannot nest.
 */
export function createPanel(root: HTMLElement, onClose: () => void): Panel {
  let panel: HTMLElement | undefined;

  function close() {
    if (!panel) return;
    panel.remove();
    panel = undefined;
    onClose();
  }

  function createButton(label: string, className: string, run: () => void) {
    const button = createElement("button", className, { type: "button" });
    button.textContent = label;
    button.addEventListener("click", run);
    return button;
  }

  return {
    close,
    open({ title, fields, submitLabel, onSubmit, actions = [] }) {
      panel?.remove();
      const current = createElement("div", "wink-panel", {
        role: "group",
        "aria-label": title,
      });
      panel = current;

      const inputs = fields.map((field) => {
        const id = uniqueId("field");
        const label = createElement("label", "wink-panel-label", { for: id });
        label.textContent = field.label;
        const input = createElement("input", "wink-panel-input", {
          id,
          type: "text",
          inputmode: field.inputMode ?? "text",
          placeholder: field.placeholder ?? "",
        });
        input.value = field.value ?? "";
        const wrapper = createElement("div", "wink-panel-field");
        wrapper.append(label, input);
        current.append(wrapper);
        return input;
      });

      const error = createElement("p", "wink-panel-error", { role: "alert" });

      function submit() {
        const message = onSubmit(inputs.map((input) => input.value.trim()));
        if (message) error.textContent = message;
        else close();
      }

      const buttons = createElement("div", "wink-panel-actions");
      buttons.append(
        createButton(submitLabel, "wink-panel-button wink-panel-submit", submit),
        ...actions.map(({ label, run }) =>
          createButton(label, "wink-panel-button", () => {
            run();
            close();
          }),
        ),
        createButton("Cancel", "wink-panel-button", close),
      );
      current.append(buttons, error);

      current.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        } else if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          submit();
        }
      });

      root.querySelector(".wink-content")?.before(current);
      inputs[0]?.focus();
      inputs[0]?.select();
    },
  };
}
