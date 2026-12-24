import type { Editor } from "@tiptap/core";
import type { Panel } from "./panel.js";

/** Let people type "example.com" or an email address and get a working link. */
function toHref(value: string): string {
  if (/^([a-z][a-z\d+.-]*:|[/#?.])/i.test(value)) return value;
  if (/^[^\s@/]+@[^\s@/]+$/.test(value)) return `mailto:${value}`;
  return `https://${value}`;
}

export function openLinkPanel(editor: Editor, panel: Panel): void {
  const href = editor.getAttributes("link").href as string | undefined;

  panel.open({
    title: "Link",
    fields: [
      {
        label: "Link address",
        value: href,
        placeholder: "https://example.com",
        inputMode: "url",
      },
    ],
    submitLabel: href ? "Update link" : "Add link",
    actions: href
      ? [
          {
            label: "Remove link",
            run: () => editor.chain().extendMarkRange("link").unsetLink().run(),
          },
        ]
      : [],
    onSubmit([address]) {
      if (!address) return "Enter a link address.";
      const newHref = toHref(address);
      const chain = editor.chain();
      const added =
        editor.state.selection.empty && !href
          ? chain
              .insertContent({
                type: "text",
                text: address,
                marks: [{ type: "link", attrs: { href: newHref } }],
              })
              .run()
          : chain.extendMarkRange("link").setLink({ href: newHref }).run();
      if (!added) return "That link address is not allowed.";
    },
  });
}
