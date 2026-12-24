import { createElement as createIcon } from "lucide";
import { createElement } from "../dom.js";
import type { Wink } from "../types.js";
import {
  type BuiltInButton,
  builtInButtons,
  type ToolbarDialogs,
  type ToolbarItem,
} from "./items.js";

interface Control {
  element: HTMLElement;
  refresh: () => void;
}

export interface ToolbarConfig {
  wink: Wink;
  items: readonly ToolbarItem[];
  dialogs: ToolbarDialogs;
  /** Name read out by screen readers. */
  label: string;
  isShown?: () => boolean;
}

const headingLevels = [1, 2, 3, 4, 5, 6] as const;

function describeShortcut(shortcut: string): string {
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
  return shortcut
    .replace("Mod", isMac ? "Cmd" : "Ctrl")
    .replace("Alt", isMac ? "Option" : "Alt");
}

function createButton(config: {
  label: string;
  tooltip: string;
  icon?: Element;
  run: () => void;
  isActive?: () => boolean;
  isDisabled: () => boolean;
}): Control {
  const { label, tooltip, icon, run, isActive, isDisabled } = config;
  const element = createElement("button", "wink-button", {
    type: "button",
    title: tooltip,
    "aria-label": label,
  });
  if (icon) {
    icon.setAttribute("aria-hidden", "true");
    element.append(icon);
  } else {
    element.textContent = label;
  }

  // Pressing a button must not take the selection away from the editor.
  element.addEventListener("mousedown", (event) => event.preventDefault());
  element.addEventListener("click", () => {
    if (!isDisabled()) run();
  });

  return {
    element,
    refresh() {
      if (isActive) element.setAttribute("aria-pressed", String(isActive()));
      // Not `disabled`: that would drop keyboard focus when Undo runs out.
      element.setAttribute("aria-disabled", String(isDisabled()));
    },
  };
}

function createHeadingSelect({ editor }: Wink, isDisabled: () => boolean): Control {
  const element = createElement("select", "wink-select", {
    "aria-label": "Text style",
  });
  element.add(new Option("Paragraph", "0"));
  for (const level of headingLevels) {
    element.add(new Option(`Heading ${level}`, String(level)));
  }

  element.addEventListener("change", () => {
    const level = headingLevels.find((option) => String(option) === element.value);
    const chain = editor.chain().focus();
    if (level) chain.setHeading({ level }).run();
    else chain.setParagraph().run();
  });

  return {
    element,
    refresh() {
      const level = headingLevels.find((option) =>
        editor.isActive("heading", { level: option }),
      );
      element.value = String(level ?? 0);
      element.disabled = isDisabled();
    },
  };
}

function createControl(
  item: Exclude<ToolbarItem, "|">,
  wink: Wink,
  dialogs: ToolbarDialogs,
): Control {
  const { isSourceOpen } = dialogs;
  if (item === "heading") return createHeadingSelect(wink, isSourceOpen);

  if (typeof item === "string") {
    const button: BuiltInButton = builtInButtons[item];
    const { editor } = wink;
    return createButton({
      label: button.label,
      tooltip: button.shortcut
        ? `${button.label} (${describeShortcut(button.shortcut)})`
        : button.label,
      icon: createIcon(button.icon, { width: 18, height: 18 }),
      run: () => button.run(editor, dialogs),
      isActive: button.isActive && (() => button.isActive!(editor, dialogs)),
      isDisabled: () =>
        item !== "source" && (isSourceOpen() || Boolean(button.isDisabled?.(editor))),
    });
  }

  return createButton({
    label: item.label,
    tooltip: item.label,
    icon: item.icon?.cloneNode(true) as Element | undefined,
    run: () => item.run(wink),
    isActive: item.isActive && (() => item.isActive!(wink)),
    isDisabled: () => isSourceOpen() || Boolean(item.isDisabled?.(wink)),
  });
}

/** One Tab stop for the whole toolbar. Arrow keys move between its controls. */
function addArrowKeys(toolbar: HTMLElement, controls: HTMLElement[]): void {
  function setTabStop(target: HTMLElement) {
    for (const control of controls) control.tabIndex = control === target ? 0 : -1;
  }
  if (controls[0]) setTabStop(controls[0]);

  toolbar.addEventListener("focusin", (event) => {
    if (event.target instanceof HTMLElement) setTabStop(event.target);
  });
  toolbar.addEventListener("keydown", (event) => {
    const index = controls.indexOf(event.target as HTMLElement);
    const targets: Record<string, number> = {
      ArrowRight: (index + 1) % controls.length,
      ArrowLeft: (index - 1 + controls.length) % controls.length,
      Home: 0,
      End: controls.length - 1,
    };
    const next = controls[targets[event.key]];
    if (index === -1 || !next) return;
    event.preventDefault();
    next.focus();
  });
}

export function createToolbar(config: ToolbarConfig): Control {
  const { wink, items, dialogs, label, isShown = () => true } = config;
  const toolbar = createElement("div", "wink-toolbar", {
    role: "toolbar",
    "aria-label": label,
  });
  const controls: Control[] = [];

  for (const item of items) {
    if (item === "|") {
      toolbar.append(createElement("span", "wink-separator", { "aria-hidden": "true" }));
    } else {
      const control = createControl(item, wink, dialogs);
      controls.push(control);
      toolbar.append(control.element);
    }
  }

  const refresh = () => {
    toolbar.hidden = !isShown();
    controls.forEach((control) => control.refresh());
  };
  refresh();
  wink.editor.on("transaction", refresh);
  addArrowKeys(
    toolbar,
    controls.map(({ element }) => element),
  );
  return { element: toolbar, refresh };
}
