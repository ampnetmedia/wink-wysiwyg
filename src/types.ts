import type { AnyExtension, Editor, JSONContent } from "@tiptap/core";
import type { UploadImage } from "./images/upload.js";
import type { HashtagOptions } from "./tags/hashtags.js";
import type { MentionOptions } from "./tags/mentions.js";
import type { ToolbarItem } from "./toolbar/items.js";

export type WinkTheme = "light" | "dark" | "auto";

export interface WinkOptions {
  /** Starting HTML. */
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
  /** Called with the new HTML after each edit by the user. */
  onChange?: (html: string) => void;
}

export interface Wink {
  /** The underlying Tiptap editor, for anything Wink does not cover. */
  readonly editor: Editor;
  /** Current HTML, or an empty string when there is no content. */
  getHTML(): string;
  getText(): string;
  getJSON(): JSONContent;
  /** Replace the content. Does not call `onChange`. */
  setContent(content: string | JSONContent): void;
  setEditable(editable: boolean): void;
  setTheme(theme: WinkTheme): void;
  focus(): void;
  /** Remove the editor and all its listeners from the page. */
  destroy(): void;
}
