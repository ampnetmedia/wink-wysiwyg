import type { Editor } from "@tiptap/core";
import { Code } from "@tiptap/extension-code";
import { Paragraph } from "@tiptap/extension-paragraph";
import { TableKit } from "@tiptap/extension-table";
import { TextAlign } from "@tiptap/extension-text-align";
import type { DocumentFormat } from "./document-format.js";

export function readHtml(editor: Editor): string {
  if (editor.isEmpty) return "";
  // Tiptap keeps an empty paragraph after a closing heading, image or list, so
  // there is somewhere to type. It is not part of what the user wrote.
  return editor.getHTML().replace(/(?<!<\/p>)<p><\/p>$/, "");
}

export function createHtmlFormat(): DocumentFormat {
  return {
    extensions: [
      Paragraph,
      Code,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TableKit,
    ],
    read: readHtml,
    write(editor, text, { undoable }) {
      editor
        .chain()
        .setMeta("addToHistory", undoable)
        .setContent(text, { emitUpdate: false })
        .run();
    },
  };
}
