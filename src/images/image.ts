import { Image } from "@tiptap/extension-image";
import { Plugin } from "@tiptap/pm/state";
import { type ImageUploader, imageFilesIn } from "./upload.js";

export type ImageAlign = "left" | "center" | "right";

/** Keep spaces and brackets from ending the address or description early. */
function toMarkdown({ src, alt, title }: Record<string, unknown>): string {
  const address = String(src ?? "");
  const description = String(alt ?? "").replace(/[\\[\]]/g, "\\$&");
  const target = /[\s()]/.test(address) ? `<${address}>` : address;
  const suffix = title ? ` "${String(title).replace(/["\\]/g, "\\$&")}"` : "";
  return `![${description}](${target}${suffix})`;
}

export function createImage(
  uploader: ImageUploader | undefined,
  /** Markdown cannot store an image's size or alignment. */
  { hasLayout }: { hasLayout: boolean },
) {
  return Image.extend({
    addAttributes() {
      return {
        ...this.parent?.(),
        ...(hasLayout && {
          align: {
            default: null,
            parseHTML: (element: HTMLElement) => element.getAttribute("data-align"),
            renderHTML: ({ align }: Record<string, unknown>) =>
              align ? { "data-align": align } : {},
          },
        }),
      };
    },

    renderMarkdown: (node) => toMarkdown(node.attrs ?? {}),

    addProseMirrorPlugins() {
      const { editor } = this;
      return [
        ...(this.parent?.() ?? []),
        new Plugin({
          props: {
            handlePaste: (view, event) => {
              const files = imageFilesIn(event.clipboardData);
              // Word and spreadsheets add a picture of the copied text. Keep the text.
              const hasText = Boolean(event.clipboardData?.getData("text/plain"));
              if (!uploader || files.length === 0 || hasText) return false;
              void uploader.upload(editor, files, view.state.selection.from);
              return true;
            },
            handleDrop: (view, event) => {
              if (!event.dataTransfer?.files.length) return false;
              // Without this the browser leaves the page to open the file.
              event.preventDefault();
              const files = imageFilesIn(event.dataTransfer);
              const position = view.posAtCoords({
                left: event.clientX,
                top: event.clientY,
              });
              if (uploader && files.length > 0) {
                void uploader.upload(
                  editor,
                  files,
                  position?.pos ?? view.state.selection.from,
                );
              }
              return true;
            },
          },
        }),
      ];
    },
  }).configure({
    HTMLAttributes: { class: "wink-image" },
    resize: {
      enabled: hasLayout,
      directions: ["bottom-right"],
      minWidth: 60,
      minHeight: 40,
      alwaysPreserveAspectRatio: true,
    },
  });
}
