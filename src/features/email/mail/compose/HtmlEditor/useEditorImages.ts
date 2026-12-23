"use client";

import type { Editor } from "@tiptap/react";
import type { RefObject } from "react";
import { inlineImageSrc } from "@/features/email/mail/compose/html";
import { INLINE_IMAGE_BYTES } from "@/features/email/mail/compose/limits";
import { errorMessage } from "@/utils/error";
import { notifyError } from "@/utils/toast";
import { readImageFile } from "./helpers";

export function useEditorImages(editorRef: RefObject<Editor | null>) {
  return async (
    files: File[],
    options?: { replace?: boolean; pos?: number },
  ) => {
    const editor = editorRef.current;
    if (!editor || files.length === 0) {
      return;
    }
    const sources: { src: string; alt: string }[] = [];
    for (const file of files) {
      if (file.size > INLINE_IMAGE_BYTES) {
        notifyError("Image must be 5MB or smaller");
        return;
      }
      try {
        const src = inlineImageSrc(await readImageFile(file));
        if (!src) {
          notifyError("Image type is invalid");
          return;
        }
        sources.push({ src, alt: file.name.replace(/\.[^.]+$/, "") });
      } catch (error) {
        notifyError(errorMessage(error, "Could not read the image"));
        return;
      }
    }
    const chain = editor.chain().focus();
    if (typeof options?.pos === "number") {
      chain.setTextSelection(options.pos);
    }
    sources.forEach((image, index) => {
      if (index === 0 && options?.replace && editor.isActive("image")) {
        chain.updateAttributes("image", image);
        return;
      }
      chain.setImage(image);
    });
    chain.run();
  };
}

export type InsertImages = ReturnType<typeof useEditorImages>;
