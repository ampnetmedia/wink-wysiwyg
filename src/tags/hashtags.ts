import { Plugin } from "@tiptap/pm/state";
import { createTagHighlight, handleTagClick } from "./tag-highlight.js";

export interface HashtagOptions {
  onClick?: (tag: string) => void;
}

const className = "wink-hashtag";
const attribute = "data-tag";

export function createHashtags({ onClick }: HashtagOptions) {
  return createTagHighlight({
    name: "hashtagHighlight",
    trigger: "#",
    className,
    attribute,
    // "#1" is usually a ranking, not a tag.
    isValid: (value) => /\p{L}/u.test(value),
  }).extend({
    addProseMirrorPlugins() {
      return [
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
    },
  });
}
