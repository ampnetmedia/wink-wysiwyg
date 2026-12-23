import { Editor, Extension } from "@tiptap/core";
import { TextAlign } from "@tiptap/extension-text-align";
import { Placeholder } from "@tiptap/extensions";
import { StarterKit } from "@tiptap/starter-kit";
import { createElement } from "./dom.js";
import { createImage } from "./images/image.js";
import { openImagePanel } from "./images/image-panel.js";
import { createImageUploader } from "./images/upload.js";
import { openLinkPanel } from "./link-panel.js";
import { createPanel } from "./panel.js";
import { createHashtags } from "./tags/hashtags.js";
import { createMentions } from "./tags/mentions.js";
import { defaultToolbar } from "./toolbar/items.js";
import { createToolbar } from "./toolbar/toolbar.js";
import type { Wink, WinkOptions } from "./types.js";

/** Turn `true` into default options, and `false` or nothing into `undefined`. */
function enabledOptions<Options extends object>(
  option: boolean | Options | undefined,
): Options | undefined {
  if (option === true) return {} as Options;
  return option || undefined;
}

/**
 * Tiptap keeps an empty paragraph after a closing heading, image or list, so
 * there is somewhere to type. It is not part of what the user wrote.
 */
function withoutTypingSpace(html: string): string {
  return html.replace(/(?<!<\/p>)<p><\/p>$/, "");
}

/** Add a Wink editor inside `element`. */
export function createWink(element: HTMLElement, options: WinkOptions = {}): Wink {
  const root = createElement("div", "wink");
  const content = createElement("div", "wink-content");
  const status = createElement("div", "wink-status", { role: "status" });
  root.append(content, status);
  root.dataset.theme = options.theme ?? "light";

  const uploader =
    options.onImageUpload &&
    createImageUploader(options.onImageUpload, (message) => {
      status.textContent = message;
    });
  const mentions = enabledOptions(options.mentions);
  const hashtags = enabledOptions(options.hashtags);

  const editor = new Editor({
    element: content,
    content: options.content ?? "",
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
        link: {
          openOnClick: false,
          // How links open is up to the site that shows them.
          HTMLAttributes: { target: null, rel: null },
        },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: options.placeholder ?? "Start typing…" }),
      createImage(uploader),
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
    onUpdate: () => options.onChange?.(wink.getHTML()),
  });

  const panel = createPanel(root, () => editor.commands.focus());
  const dialogs = {
    openLink: () => openLinkPanel(editor, panel),
    openImage: () => openImagePanel(editor, panel, uploader),
  };

  const wink: Wink = {
    editor,
    getHTML: () => (editor.isEmpty ? "" : withoutTypingSpace(editor.getHTML())),
    getText: () => editor.getText(),
    getJSON: () => editor.getJSON(),
    setContent: (newContent) => {
      editor.commands.setContent(newContent, { emitUpdate: false });
    },
    setEditable: (editable) => {
      editor.setEditable(editable, false);
      root.dataset.editable = String(editable);
    },
    setTheme: (theme) => {
      root.dataset.theme = theme;
    },
    focus: () => {
      editor.commands.focus();
    },
    destroy: () => {
      editor.destroy();
      root.remove();
    },
  };

  root.dataset.editable = String(editor.isEditable);
  if (options.toolbar !== false) {
    root.prepend(createToolbar(wink, options.toolbar ?? defaultToolbar, dialogs));
  }
  element.append(root);
  return wink;
}
