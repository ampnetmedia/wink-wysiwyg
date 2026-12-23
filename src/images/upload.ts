import type { Editor } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";

/** Store an image and return the URL to show it from. */
export type UploadImage = (file: File) => Promise<string>;

export interface ImageUploader {
  /** Upload images, then add them at `position` even if the text around it changed. */
  upload(editor: Editor, files: File[], position: number): Promise<void>;
}

export function imageFilesIn(data: DataTransfer | null): File[] {
  return [...(data?.files ?? [])].filter((file) => file.type.startsWith("image/"));
}

export function createImageUploader(
  uploadImage: UploadImage,
  showStatus: (message: string) => void,
): ImageUploader {
  return {
    async upload(editor, files, position) {
      let target = position;
      const followEdits = ({ transaction }: { transaction: Transaction }) => {
        target = transaction.mapping.map(target);
      };
      editor.on("transaction", followEdits);
      showStatus("Uploading image…");

      try {
        for (const file of files) {
          const src = await uploadImage(file);
          if (editor.isDestroyed) return;
          editor
            .chain()
            .insertContentAt(target, { type: "image", attrs: { src, alt: "" } })
            .run();
        }
        showStatus("");
      } catch (error) {
        console.error("Wink: image upload failed.", error);
        showStatus("The image could not be uploaded.");
      } finally {
        editor.off("transaction", followEdits);
      }
    },
  };
}
