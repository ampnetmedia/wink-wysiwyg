import { Editor, Extension } from "@tiptap/core";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Placeholder } from "@tiptap/extensions";
import { StarterKit } from "@tiptap/starter-kit";
import { createElement } from "./dom.js";
import { createHtmlFormat, readHtml } from "./formats/html-format.js";
import { createMarkdownFormat } from "./formats/markdown-format.js";
import { createImage } from "./images/image.js";
import { openImagePanel } from "./images/image-panel.js";
import { createImageUploader } from "./images/upload.js";
import { openLinkPanel } from "./link-panel.js";
import { createPanel } from "./panel.js";
import { createSourceView } from "./source-view.js";
import { createHashtags } from "./tags/hashtags.js";
import { createMentions } from "./tags/mentions.js";
import { defaultToolbar, toolbarForMarkdown } from "./toolbar/items.js";
import { tableTools } from "./toolbar/table-tools.js";
import { createToolbar } from "./toolbar/toolbar.js";
import type { Wink, WinkOptions } from "./types.js";
import { followVisibleArea } from "./visible-area.js";

/** Turn `true` into default options, and `false` or nothing into `undefined`. */
function enabledOptions<Options extends object>(
  option: boolean | Options | undefined,
): Options | undefined {
  if (option === true) return {} as Options;
  return option || undefined;
}

/** Add a Wink editor inside `element`. */
export function createWink(element: HTMLElement, options: WinkOptions = {}): Wink {
  const root = createElement("div", "wink");
  // The toolbars and the link panel share a box, so they stay in view together.
  const tools = createElement("div", "wink-tools");
  const content = createElement("div", "wink-content");
  const status = createElement("div", "wink-status", { role: "status" });
  root.append(tools, content, status);
  root.dataset.theme = options.theme ?? "light";

  const isMarkdown = options.format === "markdown";
  const format = isMarkdown ? createMarkdownFormat() : createHtmlFormat();

  const uploader =
    options.onImageUpload &&
    createImageUploader(options.onImageUpload, (message) => {
      status.textContent = message;
    });
  const mentions = enabledOptions(options.mentions);
  const hashtags = enabledOptions(options.hashtags);

  const editor = new Editor({
    element: content,
    editable: options.editable ?? true,
    autofocus: options.autofocus ?? false,
    // The same rules are in wink.css. Injecting them breaks strict security policies.
    injectCSS: false,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": options.ariaLabel ?? "Rich text editor",
      },
    },
    extensions: [
      StarterKit.configure({
        // Each format brings its own version of these.
        paragraph: false,
        code: false,
        // Markdown has no underline.
        ...(isMarkdown ? { underline: false as const } : {}),
        link: {
          openOnClick: false,
          // How links open is up to the site that shows them.
          HTMLAttributes: { target: null, rel: null },
        },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      ...format.extensions,
      Placeholder.configure({ placeholder: options.placeholder ?? "Start typing…" }),
      createImage(uploader, { hasLayout: !isMarkdown }),
      ...(mentions ? [createMentions(mentions, root)] : []),
      ...(hashtags ? [createHashtags(hashtags)] : []),
      Extension.create({
        name: "winkShortcuts",
        addKeyboardShortcuts: () => ({
          "Mod-k": () => {
            dialogs.openLink();
            return true;
          },
        }),
      }),
      ...(options.extensions ?? []),
    ],
    onUpdate: () => options.onChange?.(wink.getValue()),
  });

  format.write(editor, options.content ?? "", { undoable: false });

  const source = createSourceView(root, {
    label: isMarkdown ? "Markdown source" : "HTML source",
    read: () => format.read(editor),
    apply: (text) => {
      format.write(editor, text, { undoable: true });
      // The editor may tidy the text, so the site needs the final version.
      if (format.read(editor) !== text) options.onChange?.(format.read(editor));
    },
    onInput: () => options.onChange?.(source.value),
    onToggle: () => {
      refreshToolbars.forEach((refresh) => refresh());
      wink.focus();
    },
  });

  const panel = createPanel(tools, () => editor.commands.focus());
  const dialogs = {
    openLink: () => openLinkPanel(editor, panel),
    openImage: () => openImagePanel(editor, panel, uploader),
    toggleSource: () => {
      // The image still has to land in the editor.
      if (uploader?.isUploading) return;
      panel.close();
      source.toggle();
    },
    isSourceOpen: () => source.isOpen,
  };

  const wink: Wink = {
    editor,
    getValue: () => (source.isOpen ? source.value : format.read(editor)),
    getHTML: () => readHtml(editor),
    getText: () => editor.getText(),
    getJSON: () => editor.getJSON(),
    setContent: (newContent) => {
      if (typeof newContent === "string") {
        format.write(editor, newContent, { undoable: false });
      } else {
        editor
          .chain()
          .setMeta("addToHistory", false)
          .setContent(newContent, { emitUpdate: false })
          .run();
      }
      if (source.isOpen) source.value = format.read(editor);
    },
    setEditable: (editable) => {
      editor.setEditable(editable, false);
      source.setEditable(editable);
      root.dataset.editable = String(editable);
    },
    setTheme: (theme) => {
      root.dataset.theme = theme;
    },
    focus: () => {
      if (source.isOpen) source.focus();
      else editor.commands.focus();
    },
    destroy: () => {
      stopFollowing();
      editor.destroy();
      root.remove();
    },
  };

  wink.setEditable(editor.isEditable);
  const refreshToolbars: (() => void)[] = [];
  if (options.toolbar !== false) {
    const items = options.toolbar ?? defaultToolbar;
    const main = createToolbar({
      wink,
      dialogs,
      label: "Formatting",
      items: isMarkdown ? toolbarForMarkdown(items) : items,
    });
    const table = createToolbar({
      wink,
      dialogs,
      label: "Table",
      items: tableTools,
      isShown: () => !source.isOpen && editor.isActive("table"),
    });
    refreshToolbars.push(main.refresh, table.refresh);
    tools.prepend(main.element, table.element);
  }
  const stopFollowing = followVisibleArea(root);
  element.append(root);
  return wink;
}
