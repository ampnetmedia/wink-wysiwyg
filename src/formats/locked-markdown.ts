import { Node } from "@tiptap/core";

/**
 * Markdown that the editor cannot show without changing it, such as an embed.
 * It can be moved or deleted here, and edited in the source view.
 */
export const LockedMarkdown = Node.create({
  name: "lockedMarkdown",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return { source: { default: "", rendered: false } };
  },

  parseHTML() {
    return [
      {
        tag: "pre.wink-locked",
        priority: 100,
        getAttrs: (element) => ({ source: element.textContent }),
      },
    ];
  },

  renderHTML({ node }) {
    return ["pre", { class: "wink-locked" }, String(node.attrs.source)];
  },

  renderMarkdown: (node) => String(node.attrs?.source ?? ""),
});
