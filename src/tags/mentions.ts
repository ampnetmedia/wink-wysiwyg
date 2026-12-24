import { Plugin } from "@tiptap/pm/state";
import { Suggestion } from "@tiptap/suggestion";
import { createSuggestionList } from "./suggestion-list.js";
import { createTagHighlight, handleTagClick } from "./tag-highlight.js";

export interface MentionSuggestion {
  /** Inserted after the "@". */
  handle: string;
  /** Shown in the list next to the handle, such as a full name. */
  label?: string;
}

export interface MentionOptions {
  /**
   * Return the people that match what was typed after "@".
   * `signal` aborts when the user has typed something newer.
   */
  suggest?: (
    query: string,
    signal: AbortSignal,
  ) => MentionSuggestion[] | Promise<MentionSuggestion[]>;
  onClick?: (handle: string) => void;
}

const className = "wink-mention";
const attribute = "data-handle";

export function createMentions(
  { suggest, onClick }: MentionOptions,
  popupContainer: HTMLElement,
) {
  return createTagHighlight({
    name: "mentionHighlight",
    trigger: "@",
    className,
    attribute,
  }).extend({
    addProseMirrorPlugins() {
      const plugins = [
        ...(this.parent?.() ?? []),
        new Plugin({
          props: {
            handleDOMEvents: {
              click: (_view, event) =>
                handleTagClick(event, className, attribute, onClick),
            },
          },
        }),
      ];
      if (!suggest) return plugins;

      return [
        ...plugins,
        Suggestion<MentionSuggestion, MentionSuggestion>({
          editor: this.editor,
          char: "@",
          allowedPrefixes: [" ", "(", "[", "{", '"', "'"],
          container: popupContainer,
          allow: ({ state }) => !state.selection.$from.parent.type.spec.code,
          items: async ({ query, signal }) => {
            try {
              return await suggest(query, signal);
            } catch (error) {
              if (!signal.aborted) {
                console.error("Wink: loading mention suggestions failed.", error);
              }
              return [];
            }
          },
          command: ({ editor, range, props }) => {
            editor
              .chain()
              .focus()
              .insertContentAt(range, { type: "text", text: `@${props.handle} ` })
              .run();
          },
          render: createSuggestionList,
        }),
      ];
    },
  });
}
