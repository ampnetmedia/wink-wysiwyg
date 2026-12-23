# Wink

A rich text editor that drops into any JavaScript app: plain JavaScript, React,
Next.js, TanStack Start, or a static page. Built on [Tiptap](https://tiptap.dev).

- Formatting, headings, lists, quotes, code, links and images
- @mentions with keyboard-friendly suggestions, and #hashtags
- Image upload by paste, drop or file picker, through your own function
- Light, dark and automatic themes, set with CSS variables
- Styles that stay inside the editor

```bash
npm install @ampnet/wink-wysiwyg
```

## Plain JavaScript

```js
import { createWink } from "@ampnet/wink-wysiwyg";
import "@ampnet/wink-wysiwyg/style.css";

const wink = createWink(document.querySelector("#editor"), {
  content: "<p>Hello</p>",
  onChange: (html) => save(html),
});
```

Without a bundler, load the single-file build. Copy `wink.browser.js` and
`wink.css` from `node_modules/@ampnet/wink-wysiwyg/dist` to your site:

```html
<link rel="stylesheet" href="/wink.css" />
<div id="editor"></div>
<script type="module">
  import { createWink } from "/wink.browser.js";
  createWink(document.querySelector("#editor"));
</script>
```

`createWink` returns:

| Member | What it does |
| --- | --- |
| `getHTML()` | Current HTML, or `""` when empty |
| `getText()`, `getJSON()` | Plain text, or Tiptap JSON |
| `setContent(content)` | Replace the content without calling `onChange` |
| `setEditable(boolean)`, `setTheme(theme)`, `focus()` | Change the running editor |
| `destroy()` | Remove the editor and its listeners |
| `editor` | The [Tiptap editor](https://tiptap.dev/docs/editor/api/editor), for everything else |

## React, Next.js and TanStack Start

```tsx
import { useState } from "react";
import { WinkEditor } from "@ampnet/wink-wysiwyg/react";
import "@ampnet/wink-wysiwyg/style.css";

export function PostForm() {
  const [html, setHtml] = useState("");
  return <WinkEditor value={html} onChange={setHtml} />;
}
```

No dynamic import or server-rendering setting is needed. The server sends an empty
box, and the editor starts in the browser. In Next.js, a component that uses state
needs `"use client"`, as usual.

`value`, `editable`, `theme` and the callbacks can change at any time. Other props
are read once, when the editor starts. That includes custom toolbar buttons. Change
the component's `key` to apply new ones. A `ref` gives you the same object that
`createWink` returns, and is `null` until the editor has started.

## Options

Every option works in both versions. React uses `value` or `defaultValue` in place of
`content`.

| Option | Default | Notes |
| --- | --- | --- |
| `content` | `""` | Starting HTML |
| `onChange(html)` | | Called after each edit |
| `placeholder` | `"Start typing…"` | |
| `editable` | `true` | |
| `autofocus` | `false` | |
| `theme` | `"light"` | `"light"`, `"dark"` or `"auto"` |
| `ariaLabel` | `"Rich text editor"` | Read out by screen readers |
| `toolbar` | all common buttons | `false`, or a list. See below |
| `mentions` | off | `true`, or `{ suggest, onClick }` |
| `hashtags` | off | `true`, or `{ onClick }` |
| `onImageUpload(file)` | | Store the file and return its URL |
| `extensions` | `[]` | Extra Tiptap extensions |

### Mentions

```js
mentions: {
  suggest: async (query, signal) => {
    const response = await fetch(`/people?q=${encodeURIComponent(query)}`, { signal });
    return response.json(); // [{ handle: "ada", label: "Ada Lovelace" }]
  },
  onClick: (handle) => openProfile(handle),
}
```

Mentions are saved as `<span class="wink-mention" data-handle="ada">@ada</span>`, and
hashtags as `<span class="wink-hashtag" data-tag="math">#math</span>`.

### Toolbar

```js
toolbar: [
  "heading", "|", "bold", "italic", "link",
  { label: "Sign", run: (wink) => wink.editor.commands.insertContent("Thanks!") },
]
```

Built-in items: `heading`, `bold`, `italic`, `underline`, `strike`, `code`,
`bulletList`, `orderedList`, `quote`, `codeBlock`, `divider`, `alignLeft`,
`alignCenter`, `alignRight`, `justify`, `link`, `image`, `undo`, `redo`, and `|` for a
separator. A custom button can also have an `icon` element, `isActive` and `isDisabled`.

### Markdown

Add Tiptap's Markdown extension:

```js
import { Markdown } from "@tiptap/markdown";

const wink = createWink(element, { extensions: [Markdown] });
wink.editor.commands.setContent("# Hello", { contentType: "markdown" });
wink.editor.getMarkdown();
```

## Styling

Set any of these on `.wink` or a parent:

```css
.wink {
  --wink-accent: #b4430f;
  --wink-background: #fff;
  --wink-surface: #f6f7f9; /* toolbar */
  --wink-text: #1a1c21;
  --wink-muted: #5d6470;
  --wink-border: #d5d9e0;
  --wink-error: #b42318;
  --wink-radius: 8px;
  --wink-font: inherit;
  --wink-min-height: 160px;
  --wink-max-height: none;
  --wink-z-index: 50; /* mention list */
}
```

## Showing saved content

Put the HTML in an element with `class="wink-content"` to get the same look.

**Clean the HTML on your server before you store or show it.** Wink drops scripts that
are pasted in, but anyone can send your server HTML that never went through Wink. Use a
sanitizer such as [DOMPurify](https://github.com/cure53/DOMPurify), and allow `class`,
`style`, `data-handle`, `data-tag` and `data-align`.

## Moving from 0.2

| 0.2 | Now |
| --- | --- |
| `import { WInkEditor } from "@ampnet/wink-wysiwyg"` | `import { WinkEditor } from "@ampnet/wink-wysiwyg/react"` |
| `dist/index.css` | `style.css` |
| `content` prop | `value` or `defaultValue` |
| `getMentionSuggestions`, `onMentionClick` | `mentions={{ suggest, onClick }}`. Suggestions are `{ handle, label }` objects |
| `onHashtagClick` | `hashtags={{ onClick }}` |
| Mentions and hashtags on by default | Off by default |
| `primaryColor`, `minHeight`, `maxHeight`, `size` | CSS variables |
| `enableImages`, `enableLinks`, `showToolbar` | `toolbar` |
| `onReady` | `ref` |
| `immediatelyRender`, `hydrationStrategy`, `WInkNoSSR` | Not needed |
| `WInkRenderer`, `sanitizeHtml` | `class="wink-content"` and your own sanitizer |
| `exportContent`, `importContent` | `getHTML()`, `getText()`, `getJSON()`, Tiptap's Markdown extension |
| `useMentions`, `useHashtags`, `useWInkEditor`, `plugins` | `wink.editor` and `extensions` |

Content saved by 0.2 still opens. The package is now ES modules only.

## Development

Needs Node 22 or newer.

```bash
npm install
npx playwright install chromium
npm run dev         # demos at /demo/ and /demo/react/, using the last build
npm run build
npm test            # builds, then runs the browser tests
npm run lint
npm run type-check
```

## License

[MIT](LICENSE)
