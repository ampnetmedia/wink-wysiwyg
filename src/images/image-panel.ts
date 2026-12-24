import type { Editor } from "@tiptap/core";
import type { Panel } from "../panel.js";
import { createElement } from "../dom.js";
import type { ImageUploader } from "./upload.js";

function chooseAndUpload(editor: Editor, uploader: ImageUploader): void {
  const picker = createElement("input", "", { type: "file", accept: "image/*" });
  picker.addEventListener("change", () => {
    const files = [...(picker.files ?? [])];
    if (files.length > 0) {
      void uploader.upload(editor, files, editor.state.selection.from);
    }
  });
  picker.click();
}

export function openImagePanel(
  editor: Editor,
  panel: Panel,
  uploader: ImageUploader | undefined,
): void {
  const selected = editor.isActive("image")
    ? (editor.getAttributes("image") as { src?: string; alt?: string })
    : undefined;

  panel.open({
    title: "Image",
    fields: [
      {
        label: "Image address",
        value: selected?.src,
        placeholder: "https://example.com/photo.jpg",
        inputMode: "url",
      },
      { label: "Description for screen readers", value: selected?.alt },
    ],
    submitLabel: selected ? "Update image" : "Add image",
    actions:
      uploader && !selected
        ? [{ label: "Upload a file", run: () => chooseAndUpload(editor, uploader) }]
        : [],
    onSubmit([src, alt]) {
      if (!src) return "Enter an image address.";
      if (selected) editor.commands.updateAttributes("image", { src, alt });
      else editor.commands.setImage({ src, alt });
    },
  });
}
