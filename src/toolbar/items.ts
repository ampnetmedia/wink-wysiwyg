import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  type IconNode,
  Image,
  Italic,
  FileCode,
  Link,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Redo,
  SquareCode,
  Strikethrough,
  Table,
  TextQuote,
  Underline,
  Undo,
} from "lucide";
import type { Editor } from "@tiptap/core";
import type { Wink } from "../types.js";

export interface ToolbarButton {
  /** Tooltip and screen reader name. Shown on the button when there is no icon. */
  label: string;
  icon?: Element;
  run: (wink: Wink) => void;
  isActive?: (wink: Wink) => boolean;
  isDisabled?: (wink: Wink) => boolean;
}

export interface BuiltInButton {
  label: string;
  icon: IconNode;
  /** Shown in the tooltip. "Mod" is Cmd on a Mac and Ctrl elsewhere. */
  shortcut?: string;
  run: (editor: Editor, dialogs: ToolbarDialogs) => void;
  isActive?: (editor: Editor, dialogs: ToolbarDialogs) => boolean;
  isDisabled?: (editor: Editor) => boolean;
}

export interface ToolbarDialogs {
  openLink: () => void;
  openImage: () => void;
  toggleSource: () => void;
  isSourceOpen: () => boolean;
}

function alignButton(
  align: "left" | "center" | "right",
  label: string,
  icon: IconNode,
  shortcut: string,
): BuiltInButton {
  return {
    label,
    icon,
    shortcut,
    run: (editor) => {
      if (editor.isActive("image")) {
        editor.chain().focus().updateAttributes("image", { align }).run();
      } else {
        editor.chain().focus().setTextAlign(align).run();
      }
    },
    isActive: (editor) =>
      editor.isActive({ textAlign: align }) || editor.isActive("image", { align }),
  };
}

export const builtInButtons = {
  bold: {
    label: "Bold",
    icon: Bold,
    shortcut: "Mod+B",
    run: (editor) => editor.chain().focus().toggleBold().run(),
    isActive: (editor) => editor.isActive("bold"),
  },
  italic: {
    label: "Italic",
    icon: Italic,
    shortcut: "Mod+I",
    run: (editor) => editor.chain().focus().toggleItalic().run(),
    isActive: (editor) => editor.isActive("italic"),
  },
  underline: {
    label: "Underline",
    icon: Underline,
    shortcut: "Mod+U",
    run: (editor) => editor.chain().focus().toggleUnderline().run(),
    isActive: (editor) => editor.isActive("underline"),
  },
  strike: {
    label: "Strikethrough",
    icon: Strikethrough,
    shortcut: "Mod+Shift+S",
    run: (editor) => editor.chain().focus().toggleStrike().run(),
    isActive: (editor) => editor.isActive("strike"),
  },
  code: {
    label: "Inline code",
    icon: Code,
    shortcut: "Mod+E",
    run: (editor) => editor.chain().focus().toggleCode().run(),
    isActive: (editor) => editor.isActive("code"),
  },
  bulletList: {
    label: "Bullet list",
    icon: List,
    shortcut: "Mod+Shift+8",
    run: (editor) => editor.chain().focus().toggleBulletList().run(),
    isActive: (editor) => editor.isActive("bulletList"),
  },
  orderedList: {
    label: "Numbered list",
    icon: ListOrdered,
    shortcut: "Mod+Shift+7",
    run: (editor) => editor.chain().focus().toggleOrderedList().run(),
    isActive: (editor) => editor.isActive("orderedList"),
  },
  taskList: {
    label: "Checklist",
    icon: ListChecks,
    shortcut: "Mod+Shift+9",
    run: (editor) => editor.chain().focus().toggleTaskList().run(),
    isActive: (editor) => editor.isActive("taskList"),
  },
  quote: {
    label: "Quote",
    icon: TextQuote,
    shortcut: "Mod+Shift+B",
    run: (editor) => editor.chain().focus().toggleBlockquote().run(),
    isActive: (editor) => editor.isActive("blockquote"),
  },
  codeBlock: {
    label: "Code block",
    icon: SquareCode,
    shortcut: "Mod+Alt+C",
    run: (editor) => editor.chain().focus().toggleCodeBlock().run(),
    isActive: (editor) => editor.isActive("codeBlock"),
  },
  divider: {
    label: "Divider",
    icon: Minus,
    run: (editor) => editor.chain().focus().setHorizontalRule().run(),
  },
  alignLeft: alignButton("left", "Align left", AlignLeft, "Mod+Shift+L"),
  alignCenter: alignButton("center", "Align center", AlignCenter, "Mod+Shift+E"),
  alignRight: alignButton("right", "Align right", AlignRight, "Mod+Shift+R"),
  justify: {
    label: "Justify",
    icon: AlignJustify,
    shortcut: "Mod+Shift+J",
    run: (editor) => editor.chain().focus().setTextAlign("justify").run(),
    isActive: (editor) => editor.isActive({ textAlign: "justify" }),
  },
  link: {
    label: "Link",
    icon: Link,
    shortcut: "Mod+K",
    run: (_editor, dialogs) => dialogs.openLink(),
    isActive: (editor) => editor.isActive("link"),
  },
  image: {
    label: "Image",
    icon: Image,
    run: (_editor, dialogs) => dialogs.openImage(),
    isActive: (editor) => editor.isActive("image"),
  },
  table: {
    label: "Table",
    icon: Table,
    run: (editor) =>
      editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
    isActive: (editor) => editor.isActive("table"),
    isDisabled: (editor) => editor.isActive("table"),
  },
  source: {
    label: "Source",
    icon: FileCode,
    run: (_editor, dialogs) => dialogs.toggleSource(),
    isActive: (_editor, dialogs) => dialogs.isSourceOpen(),
  },
  undo: {
    label: "Undo",
    icon: Undo,
    shortcut: "Mod+Z",
    run: (editor) => editor.chain().focus().undo().run(),
    isDisabled: (editor) => !editor.can().undo(),
  },
  redo: {
    label: "Redo",
    icon: Redo,
    shortcut: "Mod+Shift+Z",
    run: (editor) => editor.chain().focus().redo().run(),
    isDisabled: (editor) => !editor.can().redo(),
  },
} satisfies Record<string, BuiltInButton>;

/** "heading" is a dropdown. "|" is a separator. */
export type BuiltInToolbarItem = keyof typeof builtInButtons | "heading" | "|";

export type ToolbarItem = BuiltInToolbarItem | ToolbarButton;

export const defaultToolbar: readonly ToolbarItem[] = [
  "heading",
  "|",
  "bold",
  "italic",
  "underline",
  "strike",
  "|",
  "bulletList",
  "orderedList",
  "taskList",
  "quote",
  "codeBlock",
  "|",
  "alignLeft",
  "alignCenter",
  "alignRight",
  "|",
  "link",
  "image",
  "table",
  "|",
  "undo",
  "redo",
  "|",
  "source",
];

const notInMarkdown = new Set<ToolbarItem>([
  "underline",
  "alignLeft",
  "alignCenter",
  "alignRight",
  "justify",
]);

/** Leave out what Markdown cannot store, and any separator that is left alone. */
export function toolbarForMarkdown(items: readonly ToolbarItem[]): ToolbarItem[] {
  return items
    .filter((item) => !notInMarkdown.has(item))
    .filter((item, index, kept) => {
      const next = kept[index + 1];
      return item !== "|" || (index > 0 && next !== undefined && next !== "|");
    });
}
