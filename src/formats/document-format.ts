import type { AnyExtension, Editor } from "@tiptap/core";

/** What the site stores: the text that `content`, `value` and `onChange` carry. */
export type ContentFormat = "html" | "markdown";

export interface WriteOptions {
  /** Whether Undo can bring the previous content back. Never undo what the site loaded. */
  undoable: boolean;
}

/** Turns the editor's document into stored text, and back. */
export interface DocumentFormat {
  /** Extensions for the formatting that this format can store. */
  extensions: AnyExtension[];
  read(editor: Editor): string;
  /** Replace the whole document without calling `onChange`. */
  write(editor: Editor, text: string, options: WriteOptions): void;
}
