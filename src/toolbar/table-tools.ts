import type { Editor } from "@tiptap/core";
import type { ToolbarButton } from "./items.js";

function tableButton(label: string, run: (editor: Editor) => void): ToolbarButton {
  return { label, run: ({ editor }) => run(editor) };
}

/** Shown in a second toolbar while the cursor is in a table. */
export const tableTools: readonly ToolbarButton[] = [
  tableButton("Add row", (editor) => editor.chain().focus().addRowAfter().run()),
  tableButton("Add column", (editor) => editor.chain().focus().addColumnAfter().run()),
  tableButton("Delete row", (editor) => editor.chain().focus().deleteRow().run()),
  tableButton("Delete column", (editor) => editor.chain().focus().deleteColumn().run()),
  tableButton("Delete table", (editor) => editor.chain().focus().deleteTable().run()),
];
