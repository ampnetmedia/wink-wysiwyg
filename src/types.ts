import type { AnyExtension, Editor, JSONContent } from "@tiptap/core";
import type { ContentFormat } from "./formats/document-format.js";
import type { UploadImage } from "./images/upload.js";
import type { HashtagOptions } from "./tags/hashtags.js";
import type { MentionOptions } from "./tags/mentions.js";
import type { ToolbarItem } from "./toolbar/items.js";

export type WinkTheme = "light" | "dark" | "auto";

export interface WinkOptions {
  /**
   * What your site stores. With "markdown", the toolbar only offers what Markdown can
   * hold, and anything Wink cannot edit is kept as a locked block. Default: "html".
   */
  format?: ContentFormat;
  /** Starting text, in the chosen `format`. */
  content?: string;
  placeholder?: string;
  editable?: boolean;
  autofocus?: boolean;
  /** "auto" follows the visitor's system setting. Default: "light". */
  theme?: WinkTheme;
  /** Name read out by screen readers. Default: "Rich text editor". */
  ariaLabel?: string;
  /** `false` hides the toolbar. An array picks and orders the buttons. */
  toolbar?: false | readonly ToolbarItem[];
  /** Highlight @names. Pass an object to add suggestions or a click handler. */
  mentions?: boolean | MentionOptions;
  /** Highlight #tags. Pass an object to add a click handler. */
  hashtags?: boolean | HashtagOptions;
  /** Store the file and return its URL. Without this, images are added by URL only. */
  onImageUpload?: UploadImage;
  /** Extra Tiptap extensions. */
  extensions?: AnyExtension[];
  /** Called after each edit by the user, with the new text in the chosen `format`. */
  onChange?: (value: string) => void;
}

export interface Wink {
  /** The underlying Tiptap editor, for anything Wink does not cover. */
  readonly editor: Editor;
  /** Current text in the chosen `format`, or an empty string when there is none. */
  getValue(): string;
  /** Current HTML, or an empty string when there is no content. */
  getHTML(): string;
  getText(): string;
  getJSON(): JSONContent;
  /** Replace the content, using the chosen `format`. Does not call `onChange`, and Undo skips it. */
  setContent(content: string | JSONContent): void;
  setEditable(editable: boolean): void;
  setTheme(theme: WinkTheme): void;
  focus(): void;
  /** Remove the editor and all its listeners from the page. */
  destroy(): void;
}
