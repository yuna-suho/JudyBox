"use client";

import { EditorContent } from "@tiptap/react";
import { useEffect } from "react";
import { previewDocument } from "@/features/email/mail/compose/html";
import EditorToolbar from "./EditorToolbar";
import TrackerPicker from "./TrackerPicker";
import { IMAGE_ACCEPT, imageFiles } from "./helpers";
import { useHtmlEditor } from "./useHtmlEditor";
import { useTrackerPicker } from "./useTrackerPicker";
import css from "./index.module.css";

export type HtmlEditorHandle = {
  openTracker: (onPlaced?: () => void) => void;
};

export default function HtmlEditor({
  value,
  onChange,
  onReady,
}: {
  value?: string;
  onChange?: (html: string) => void;
  onReady?: (handle: HtmlEditorHandle | null) => void;
}) {
  const state = useHtmlEditor({ value, onChange });
  const picker = useTrackerPicker(state);
  const { editor, mode, imageInput, imageTarget, wrapRef, insertImages } = state;
  const { setMode } = state;
  const { openTracker } = picker;

  useEffect(() => {
    onReady?.({
      openTracker: (onPlaced?: () => void) => {
        setMode("edit");
        openTracker(onPlaced);
      },
    });
    return () => onReady?.(null);
  }, [onReady, openTracker, setMode, editor]);

  return (
    <div ref={wrapRef} className={css.wrap}>
      <input
        ref={imageInput}
        className={css.file}
        type="file"
        accept={IMAGE_ACCEPT}
        hidden
        multiple
        onChange={(event) => {
          const files = imageFiles(event.target.files);
          const target = imageTarget.current;
          event.target.value = "";
          if (!editor || !target || files.length === 0) {
            return;
          }
          const chain = editor.chain().focus();
          if (target.selected) {
            chain.setNodeSelection(target.from);
          } else {
            chain.setTextSelection({ from: target.from, to: target.to });
          }
          chain.run();
          void insertImages(files, { replace: target.selected });
        }}
      />
      <EditorToolbar
        state={state}
        html={value || ""}
        onOpenTracker={() => picker.openTracker()}
      />
      <div hidden={mode === "preview"}>
        <EditorContent editor={editor} className={css.editor} />
      </div>
      {mode === "preview" ? (
        <iframe
          className={css.preview}
          title="Message preview"
          sandbox="allow-same-origin"
          srcDoc={previewDocument(value || "")}
        />
      ) : null}
      <TrackerPicker picker={picker} />
    </div>
  );
}
