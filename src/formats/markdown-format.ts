import type { Editor } from "@tiptap/core";
import { Code } from "@tiptap/extension-code";
import { Paragraph } from "@tiptap/extension-paragraph";
import { TableCell, TableHeader, TableKit } from "@tiptap/extension-table";
import { Markdown } from "@tiptap/markdown";
import { Node } from "@tiptap/pm/model";
import { Selection } from "@tiptap/pm/state";
import { Marked } from "marked";
import type { DocumentFormat } from "./document-format.js";
import { LockedMarkdown } from "./locked-markdown.js";

/** The Markdown that a block was loaded from. */
interface BlockSource {
  text: string;
  /** The blank lines between this block and the next one. */
  gap: string;
  next?: BlockSource;
}

/** Stop text such as "- 5 degrees" from turning into a list. */
function escapeLineStarts(markdown: string): string {
  return markdown
    .replace(/^[ \t]+/gm, "")
    .replace(/^(?=(?:#{1,6}|[-+])(?:\s|$)|-{2,}\s*$|=+\s*$)/gm, "\\")
    .replace(/^(\d+)(?=[.)](?:\s|$))/gm, "$1\\");
}

const MarkdownParagraph = Paragraph.extend({
  renderMarkdown(node, helpers, context) {
    return escapeLineStarts(this.parent?.(node, helpers, context) ?? "");
  },
});

/** Marked without the editor's additions, to see Markdown as a website would. */
const plainMarked = new Marked();

const blockTag =
  /\s*(<\/?(?:p|h[1-6]|ul|ol|li|blockquote|table|thead|tbody|tr|th|td|hr|br|pre)\b[^>]*>)\s*/g;

/** HTML without the differences that readers cannot see. */
function toComparableHtml(markdown: string): string {
  return plainMarked
    .parse(markdown, { async: false })
    .split(/(<pre[\s\S]*?<\/pre>)/)
    .map((part, index) =>
      index % 2 === 1 ? part : part.replace(/\s+/g, " ").replace(blockTag, "$1"),
    )
    .join("")
    // A bold link looks the same as a link with bold text.
    .replace(
      /<(strong|em|del)>(<a [^>]*>)((?:(?!<\/a>).)*)<\/a><\/\1>/g,
      "$2<$1>$3</$1></a>",
    )
    .replace(/<li><p>/g, "<li>")
    .replace(/<\/p>(?=<\/li>|<[uo]l\b)/g, "");
}

function serialize(editor: Editor, node: Node): string {
  const markdown = editor.markdown?.serialize({ type: "doc", content: [node.toJSON()] });
  return (markdown ?? "").replace(/^\n+/, "").trimEnd();
}

/**
 * Turn one Markdown block into an editor block. Return `undefined` if saving it
 * again would change what readers see.
 */
function parseBlock(editor: Editor, text: string, definitions: string): Node | undefined {
  // Link addresses can be defined in another block: "[docs]: https://example.com".
  const withDefinitions = (markdown: string) =>
    definitions ? `${markdown}\n\n${definitions}` : markdown;
  try {
    const blocks = editor.markdown?.parse(withDefinitions(text)).content ?? [];
    if (blocks.length !== 1) return undefined;
    const node = Node.fromJSON(editor.schema, blocks[0]);
    node.check();
    const saved = serialize(editor, node);
    const isUnchanged =
      saved !== "" &&
      toComparableHtml(withDefinitions(saved)) === toComparableHtml(withDefinitions(text));
    return isUnchanged ? node : undefined;
  } catch {
    // The editor has no place for this content.
    return undefined;
  }
}

/**
 * Stores Markdown without losing any of it.
 *
 * Tiptap's own conversion drops what it does not know. So each block is checked as
 * it loads, and becomes a locked block if it would not survive. Blocks that the user
 * does not touch are saved exactly as they were written.
 */
export function createMarkdownFormat(): DocumentFormat {
  // Editor nodes never change. An edit makes a new node, which has no source here.
  const sources = new WeakMap<Node, BlockSource>();
  let loaded: { text: string; doc: Node } | undefined;

  return {
    extensions: [
      Markdown,
      MarkdownParagraph,
      // Markdown allows code inside bold text and links. Tiptap does not by default.
      Code.extend({ excludes: "code" }),
      LockedMarkdown,
      // A cell in a Markdown table holds one paragraph.
      TableKit.configure({ tableCell: false, tableHeader: false }),
      TableCell.extend({ content: "paragraph" }),
      TableHeader.extend({ content: "paragraph" }),
    ],

    read(editor) {
      const { doc } = editor.state;
      if (loaded?.doc.eq(doc)) return loaded.text;

      let markdown = "";
      let previous: BlockSource | undefined;
      doc.forEach((node) => {
        const source = sources.get(node);
        const text = source?.text ?? serialize(editor, node);
        if (!text) return;
        if (markdown) {
          const isStillNext = source !== undefined && previous?.next === source;
          markdown += isStillNext ? previous?.gap : "\n\n";
        }
        markdown += text;
        previous = source;
      });
      // Keep the line break that many files end with.
      return markdown && loaded?.text.endsWith("\n") ? `${markdown}\n` : markdown;
    },

    write(editor, text, { undoable }) {
      const tokens = plainMarked.lexer(text);
      const definitions = tokens
        .filter(({ type }) => type === "def")
        .map(({ raw }) => raw.trim())
        .join("\n");

      const blocks: { node: Node; source: BlockSource }[] = [];
      for (const { type, raw } of tokens) {
        const previous = blocks.at(-1)?.source;
        const blockText = raw.trimEnd();
        if (type === "space" || !blockText) {
          if (previous) previous.gap += raw;
          continue;
        }
        const source = { text: blockText, gap: raw.slice(blockText.length) };
        if (previous) previous.next = source;
        const node =
          parseBlock(editor, blockText, definitions) ??
          editor.schema.nodes.lockedMarkdown.create({ source: blockText });
        blocks.push({ node, source });
      }

      const { tr } = editor.state;
      tr.replaceWith(
        0,
        tr.doc.content.size,
        blocks.length > 0
          ? blocks.map(({ node }) => node)
          : editor.schema.nodes.paragraph.create(),
      );
      tr.setSelection(Selection.atStart(tr.doc));
      tr.setMeta("preventUpdate", true).setMeta("addToHistory", undoable);
      editor.view.dispatch(tr);

      // Read the nodes back: highlighting a mention replaces its paragraph.
      const { doc } = editor.state;
      blocks.forEach(({ source }, index) => sources.set(doc.child(index), source));
      loaded = { text, doc };
    },
  };
}
