"use client";

import {
  BoldOutlined,
  ItalicOutlined,
  LinkOutlined,
  OrderedListOutlined,
  PictureOutlined,
  RedoOutlined,
  StrikethroughOutlined,
  UnderlineOutlined,
  UndoOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Button, Input, Modal, Segmented } from "antd";
import { useEffect, useState } from "react";
import { previewDocument, safeImageUrl } from "@/features/email/html";
import css from "./index.module.css";

const EmailImage = Image.extend({
  parseHTML() {
    return [
      {
        tag: "img[src]",
        getAttrs: (element) => {
          if (!(element instanceof HTMLElement)) {
            return false;
          }
          const src = safeImageUrl(element.getAttribute("src") || "");
          if (!src) {
            return false;
          }
          return { src, alt: element.getAttribute("alt") };
        },
      },
    ];
  },
  addInputRules() {
    return [];
  },
});

type ImageTarget = {
  from: number;
  to: number;
  selected: boolean;
};

function safeLink(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }
  try {
    const url = new URL(trimmed.includes(":") ? trimmed : `https://${trimmed}`);
    if (
      url.protocol !== "http:" &&
      url.protocol !== "https:" &&
      url.protocol !== "mailto:"
    ) {
      return "";
    }
    return url.toString();
  } catch {
    return "";
  }
}

export default function HtmlEditor({
  value,
  onChange,
}: {
  value?: string;
  onChange?: (html: string) => void;
}) {
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [imageOpen, setImageOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageError, setImageError] = useState("");
  const [imageTarget, setImageTarget] = useState<ImageTarget | null>(null);
  const [active, setActive] = useState({
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    bulletList: false,
    orderedList: false,
    link: false,
    image: false,
  });
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: false,
        underline: false,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        defaultProtocol: "https",
        HTMLAttributes: { rel: "noopener noreferrer" },
      }),
      EmailImage.configure({ allowBase64: false }),
      Placeholder.configure({ placeholder: "Write the message" }),
    ],
    content: value || "",
    editorProps: {
      attributes: { class: css.surface },
    },
    onUpdate: ({ editor: current }) => {
      onChange?.(current.isEmpty ? "" : current.getHTML());
    },
    onTransaction: ({ editor: current }) => {
      setActive({
        bold: current.isActive("bold"),
        italic: current.isActive("italic"),
        underline: current.isActive("underline"),
        strike: current.isActive("strike"),
        bulletList: current.isActive("bulletList"),
        orderedList: current.isActive("orderedList"),
        link: current.isActive("link"),
        image: current.isActive("image"),
      });
    },
  });

  useEffect(() => {
    if (!editor || value || editor.isEmpty) {
      return;
    }
    editor.commands.clearContent();
    setMode("edit");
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

  const openImage = () => {
    if (!editor) {
      return;
    }
    const { from, to } = editor.state.selection;
    const selected = editor.isActive("image");
    setImageTarget({ from, to, selected });
    setImageUrl(
      selected ? String(editor.getAttributes("image").src || "") : "https://",
    );
    setImageError("");
    setImageOpen(true);
  };

  const applyImage = () => {
    if (!editor || !imageTarget) {
      return;
    }
    const src = safeImageUrl(imageUrl);
    const chain = editor.chain().focus();
    if (imageTarget.selected) {
      chain.setNodeSelection(imageTarget.from);
    } else {
      chain.setTextSelection({ from: imageTarget.from, to: imageTarget.to });
    }
    if (!src) {
      if (imageTarget.selected && !imageUrl.trim()) {
        chain.deleteSelection().run();
        setImageOpen(false);
        return;
      }
      setImageError("Enter an http or https URL");
      return;
    }
    if (imageTarget.selected) {
      chain.updateAttributes("image", { src }).run();
    } else {
      chain.setImage({ src }).run();
    }
    setImageOpen(false);
  };

  return (
    <div className={css.wrap}>
      <div className={css.bar}>
        <div className={css.tools}>
          <Button
            size="small"
            type={active.bold ? "primary" : "text"}
            icon={<BoldOutlined />}
            disabled={!editor}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          />
          <Button
            size="small"
            type={active.italic ? "primary" : "text"}
            icon={<ItalicOutlined />}
            disabled={!editor}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          />
          <Button
            size="small"
            type={active.underline ? "primary" : "text"}
            icon={<UnderlineOutlined />}
            disabled={!editor}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
          />
          <Button
            size="small"
            type={active.strike ? "primary" : "text"}
            icon={<StrikethroughOutlined />}
            disabled={!editor}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => editor?.chain().focus().toggleStrike().run()}
          />
          <Button
            size="small"
            type={active.bulletList ? "primary" : "text"}
            icon={<UnorderedListOutlined />}
            disabled={!editor}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          />
          <Button
            size="small"
            type={active.orderedList ? "primary" : "text"}
            icon={<OrderedListOutlined />}
            disabled={!editor}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          />
          <Button
            size="small"
            type={active.link ? "primary" : "text"}
            icon={<LinkOutlined />}
            disabled={!editor}
            onMouseDown={(event) => event.preventDefault()}
            onClick={setLink}
          />
          <Button
            size="small"
            type={active.image ? "primary" : "text"}
            icon={<PictureOutlined />}
            aria-label="Image"
            disabled={!editor}
            onMouseDown={(event) => event.preventDefault()}
            onClick={openImage}
          />
          <Button
            size="small"
            type="text"
            icon={<UndoOutlined />}
            disabled={!editor}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => editor?.chain().focus().undo().run()}
          />
          <Button
            size="small"
            type="text"
            icon={<RedoOutlined />}
            disabled={!editor}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => editor?.chain().focus().redo().run()}
          />
        </div>
        <Segmented
          size="small"
          value={mode}
          onChange={(next) => setMode(next === "preview" ? "preview" : "edit")}
          options={[
            { label: "Edit", value: "edit" },
            { label: "Preview", value: "preview" },
          ]}
        />
      </div>
      <div hidden={mode === "preview"}>
        <EditorContent editor={editor} className={css.editor} />
      </div>
      {mode === "preview" ? (
        <iframe
          className={css.preview}
          title="Message preview"
          sandbox=""
          srcDoc={previewDocument(value || "")}
        />
      ) : null}
      <Modal
        title="Image URL"
        open={imageOpen}
        okText={imageTarget?.selected ? "Update" : "Insert"}
        cancelText="Cancel"
        onOk={applyImage}
        onCancel={() => setImageOpen(false)}
        destroyOnHidden
      >
        <Input
          value={imageUrl}
          autoFocus
          placeholder="https://"
          status={imageError ? "error" : ""}
          onChange={(event) => {
            setImageUrl(event.target.value);
            setImageError("");
          }}
          onPressEnter={(event) => {
            event.preventDefault();
            applyImage();
          }}
        />
        {imageError ? (
          <div className={css.imageError}>{imageError}</div>
        ) : null}
      </Modal>
    </div>
  );
}
