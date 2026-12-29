# Wink

A rich text editor for any JavaScript app, published as `@ampnet/wink-wysiwyg`.
This repo is public: nothing private goes in it.

## Layout

- `src/create-wink.ts`: the core. Plain TypeScript on Tiptap, with no framework.
- `src/react.tsx`: a thin wrapper. Behavior belongs in the core, never here.
- `src/toolbar/`, `src/tags/` (mentions and hashtags), `src/images/`
- `src/formats/`: how the document is read and stored, as HTML or Markdown
- `src/wink.css`: plain CSS, copied to `dist/` as is
- `demo/`, `tests/`: both load the built package
- `logo/`: for the README and other sites. `wink-small.svg` is for 32 pixels and under. The
  logo never goes in the editor, which has to blend into other people's sites.

## Commands

`npm run build`, `npm test` (builds first), `npm run lint`, `npm run type-check`.
Type checking reads `dist/`, so build first. Restart `npm run dev` after a build: Vite does
not notice changes in `dist/`.

## Rules

- Let Tiptap handle keys, paste, copy and focus. Wink 0.2 added its own listeners on top,
  and every action ran twice.
- Never dispatch a transaction from an update handler. Use `appendTransaction`, or undo breaks.
- Markdown mode must never lose content. A block that does not survive a round trip is
  locked, and an untouched block is saved exactly as it was written.
- Check changes to the toolbar or focus in iPhone Safari with the keyboard open. It moves the
  page in a way Chromium does not.
- Scope every CSS rule to a `wink-` class. No resets and no Tailwind.
- Importing the package must not touch `window` or `document`, so it can load on a server.
- Fix a bug with a browser test that fails first. Test through `createWink` or `WinkEditor`.
- Tests run in Chromium, Firefox and WebKit (Safari's engine). For one: `npm test -- --project firefox`.
- React to clicks with ProseMirror's `handleClick`. A redraw can swallow the DOM `click` event.
- Merging to `main` publishes to npm when the version in `package.json` is new. It signs in
  as a trusted publisher, which is set on npmjs.com, so there is no npm token.
