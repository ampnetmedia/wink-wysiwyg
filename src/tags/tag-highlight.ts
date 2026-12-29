import { Mark, mergeAttributes } from "@tiptap/core";
import type { MarkType, Node } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import { Plugin, PluginKey } from "@tiptap/pm/state";

interface TagHighlightConfig {
  name: string;
  /** The character that starts a tag, such as "@". */
  trigger: string;
  className: string;
  /** The data attribute that holds the tag without its trigger. */
  attribute: string;
  isValid?: (value: string) => boolean;
}

interface TagRange {
  from: number;
  to: number;
  value: string;
}

/**
 * A mark that follows the text: "@adam" is marked as soon as it is typed.
 *
 * The mark is applied in `appendTransaction`, so it joins the undo step of the
 * edit that caused it. Dispatching a separate transaction would break undo.
 */
export function createTagHighlight(config: TagHighlightConfig) {
  const { name, trigger, className, attribute, isValid = () => true } = config;
  // A tag starts a line or follows a space or opening punctuation, so the "@"
  // in an email address does not count. It may contain, but not end with, "." or "-".
  const pattern = new RegExp(
    `(^|[\\s\\ufffc(\\[{"'])${trigger}([\\p{L}\\p{N}_](?:[\\p{L}\\p{N}_.-]*[\\p{L}\\p{N}_])?)`,
    "gu",
  );

  function findTags(block: Node, blockStart: number): TagRange[] {
    // One placeholder character per inline node keeps text offsets equal to positions.
    const text = block.textBetween(0, block.content.size, undefined, "\ufffc");
    return [...text.matchAll(pattern)]
      .map((match) => {
        const from = blockStart + match.index + match[1].length;
        return { from, to: from + 1 + match[2].length, value: match[2] };
      })
      .filter(({ value }) => isValid(value));
  }

  function findMarks(block: Node, blockStart: number, type: MarkType): TagRange[] {
    const ranges: TagRange[] = [];
    block.forEach((child, offset) => {
      const mark = type.isInSet(child.marks);
      if (!mark) return;
      const from = blockStart + offset;
      const to = from + child.nodeSize;
      const value = String(mark.attrs.value);
      const previous = ranges.at(-1);
      if (previous?.to === from && previous.value === value) previous.to = to;
      else ranges.push({ from, to, value });
    });
    return ranges;
  }

  function syncMarks(tr: Transaction, type: MarkType): boolean {
    const code = type.schema.marks.code;
    const { doc } = tr;
    let changed = false;

    doc.descendants((block, position) => {
      if (!block.isTextblock) return true;
      if (!block.type.allowsMarkType(type)) return false;

      const start = position + 1;
      const wanted = findTags(block, start).filter(
        ({ from, to }) => !code || !doc.rangeHasMark(from, to, code),
      );
      const current = findMarks(block, start, type);
      if (JSON.stringify(wanted) === JSON.stringify(current)) return false;

      changed = true;
      tr.removeMark(start, start + block.content.size, type);
      for (const { from, to, value } of wanted) {
        tr.addMark(from, to, type.create({ value }));
      }
      return false;
    });

    return changed;
  }

  return Mark.create({
    name,
    inclusive: false,

    addAttributes() {
      return {
        value: {
          default: "",
          parseHTML: (element) => element.getAttribute(attribute) ?? "",
          renderHTML: ({ value }) => ({ [attribute]: value }),
        },
      };
    },

    parseHTML() {
      return [{ tag: `span.${className}` }];
    },

    renderHTML({ HTMLAttributes }) {
      return ["span", mergeAttributes({ class: className }, HTMLAttributes), 0];
    },

    onCreate() {
      const tr = this.editor.state.tr;
      if (!syncMarks(tr, this.type)) return;
      this.editor.view.dispatch(
        tr.setMeta("addToHistory", false).setMeta("preventUpdate", true),
      );
    },

    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: new PluginKey(name),
          appendTransaction: (transactions, _before, state) => {
            if (!transactions.some(({ docChanged }) => docChanged)) return null;
            const tr = state.tr;
            if (!syncMarks(tr, this.type)) return null;
            // Keep bold and similar choices made just before typing.
            return tr.setStoredMarks(state.storedMarks);
          },
        }),
      ];
    },
  });
}

/**
 * Call `onClick` with the tag's value when the reader clicks a highlighted tag.
 *
 * Use this from ProseMirror's `handleClick`, not a DOM click listener. Moving the cursor
 * can redraw the tag between press and release, and then the browser sends no click.
 */
export function handleTagClick(
  event: MouseEvent,
  className: string,
  attribute: string,
  onClick: ((value: string) => void) | undefined,
): void {
  if (!onClick || event.button !== 0 || !(event.target instanceof Element)) return;
  const value = event.target.closest(`.${className}`)?.getAttribute(attribute);
  if (value) onClick(value);
}
