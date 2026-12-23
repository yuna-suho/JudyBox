import type { EditorView } from "@tiptap/pm/view";
import type { RefObject } from "react";
import { notifyError } from "@/utils/toast";
import { imageFiles } from "./helpers";
import type { InsertImages } from "./useEditorImages";
import css from "./index.module.css";

export function editorProps(
  wrapRef: RefObject<HTMLDivElement | null>,
  insertImages: InsertImages,
) {
  return {
    attributes: { class: css.surface },
    handleDOMEvents: {
      dragenter: () => {
        wrapRef.current?.classList.add(css.drop);
        return false;
      },
      dragover: (_view: EditorView, event: DragEvent) => {
        if (event.dataTransfer?.types.includes("Files")) {
          event.preventDefault();
        }
        return false;
      },
      dragleave: (_view: EditorView, event: DragEvent) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !wrapRef.current?.contains(next)) {
          wrapRef.current?.classList.remove(css.drop);
        }
        return false;
      },
      drop: () => {
        wrapRef.current?.classList.remove(css.drop);
        return false;
      },
    },
    handleDrop: (
      view: EditorView,
      event: DragEvent,
      _slice: unknown,
      moved: boolean,
    ) => {
      wrapRef.current?.classList.remove(css.drop);
      if (moved) {
        return false;
      }
      const files = Array.from(event.dataTransfer?.files || []);
      if (files.length === 0) {
        return false;
      }
      event.preventDefault();
      const images = imageFiles(files);
      if (images.length === 0) {
        notifyError("Drop a JPEG, PNG, GIF, or WebP image");
        return true;
      }
      const coords = view.posAtCoords({
        left: event.clientX,
        top: event.clientY,
      });
      void insertImages(images, { pos: coords?.pos });
      return true;
    },
    handlePaste: (_view: EditorView, event: ClipboardEvent) => {
      const images = imageFiles(event.clipboardData?.files);
      if (images.length === 0) {
        return false;
      }
      event.preventDefault();
      void insertImages(images);
      return true;
    },
  };
}