"use client";

import TiptapLink from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import { useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState } from "react";
import { trackerIdFromMediaUrl } from "@/features/email/mail/compose/html";
import { EmailImage } from "./EmailImage";
import { editorProps } from "./editorProps";
import { safeLink, type EditorActive, type ImageTarget } from "./helpers";
import { useEditorImages } from "./useEditorImages";

export function useHtmlEditor({
  value,
  onChange,
}: {
  value?: string;
  onChange?: (html: string) => void;
}) {
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const imageInput = useRef<HTMLInputElement>(null);
  const imageTarget = useRef<ImageTarget | null>(null);
  const editorRef = useRef<Editor | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<EditorActive>({
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    bulletList: false,
    orderedList: false,
    link: false,
    image: false,
    tracker: false,
  });
  const insertImages = useEditorImages(editorRef);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: false,
        underline: false,
      }),
      Underline,
      TiptapLink.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        defaultProtocol: "https",
        HTMLAttributes: { rel: "noopener noreferrer" },
      }),
      EmailImage.configure({ allowBase64: true }),
      Placeholder.configure({ placeholder: "Write the message" }),
    ],
    content: value || "",
    editorProps: editorProps(wrapRef, insertImages),
    onUpdate: ({ editor: current }) => {
      onChange?.(current.isEmpty ? "" : current.getHTML());
    },
    onTransaction: ({ editor: current }) => {
      const src = current.isActive("image")
        ? String(current.getAttributes("image").src || "")
        : "";
      setActive({
        bold: current.isActive("bold"),
        italic: current.isActive("italic"),
        underline: current.isActive("underline"),
        strike: current.isActive("strike"),
        bulletList: current.isActive("bulletList"),
        orderedList: current.isActive("orderedList"),
        link: current.isActive("link"),
        image: current.isActive("image") && !trackerIdFromMediaUrl(src),
        tracker: Boolean(trackerIdFromMediaUrl(src)),
      });
    },
  });

  editorRef.current = editor;

  useEffect(() => {
    if (!editor) {
      return;
    }
    const next = value || "";
    const current = editor.isEmpty ? "" : editor.getHTML();
    if (next === current) {
      return;
    }
    if (!next) {
      editor.commands.clearContent();
      setMode("edit");
      return;
    }
    editor.commands.setContent(next, { emitUpdate: false });
  }, [editor, value]);

  const setLink = () => {
    if (!editor) {
      return;
    }
    const previous =
      typeof editor.getAttributes("link").href === "string"
        ? editor.getAttributes("link").href
        : "";
    const entered = window.prompt("Link URL", previous || "https://");
    if (entered === null) {
      return;
    }
    const href = safeLink(entered);
    if (!href) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
  };

  const currentTarget = (): ImageTarget | null => {
    if (!editor) {
      return null;
    }
    const { from, to } = editor.state.selection;
    return { from, to, selected: editor.isActive("image") };
  };

  const openImage = () => {
    const target = currentTarget();
    if (!editor || !target) {
      return;
    }
    imageTarget.current = target;
    imageInput.current?.click();
  };

  return {
    editor,
    mode,
    setMode,
    imageInput,
    imageTarget,
    wrapRef,
    active,
    insertImages,
    setLink,
    currentTarget,
    openImage,
  };
}

export type HtmlEditorState = ReturnType<typeof useHtmlEditor>;
