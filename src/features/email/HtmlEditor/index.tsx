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
import TiptapLink from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Button, Flex, Modal, Segmented, Spin, Typography } from "antd";
import NextLink from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  previewDocument,
  safeImageUrl,
  trackerIdFromMediaUrl,
  trackerPreviewSrc,
} from "@/features/email/html";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError } from "@/utils/toast";
import type { TrackerRow } from "@/types";
import css from "./index.module.css";

const { Text } = Typography;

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
  addNodeView() {
    return ({ node }) => {
      const img = document.createElement("img");
      const paint = (current: { attrs: Record<string, unknown>; type: { name: string } }) => {
        const src = typeof current.attrs.src === "string" ? current.attrs.src : "";
        const shown = trackerPreviewSrc(src);
        if (shown) {
          img.src = shown;
        } else if (src && !trackerIdFromMediaUrl(src)) {
          img.src = src;
        } else {
          img.removeAttribute("src");
        }
        const alt = typeof current.attrs.alt === "string" ? current.attrs.alt : "";
        if (alt) {
          img.alt = alt;
        } else {
          img.removeAttribute("alt");
        }
      };
      paint(node);
      return {
        dom: img,
        ignoreMutation: () => true,
        update(updated) {
          if (updated.type.name !== node.type.name) {
            return false;
          }
          paint(updated);
          return true;
        },
      };
    };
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
  const [imageTarget, setImageTarget] = useState<ImageTarget | null>(null);
  const [trackers, setTrackers] = useState<TrackerRow[]>([]);
  const [trackersLoading, setTrackersLoading] = useState(false);
  const [selectedTrackerId, setSelectedTrackerId] = useState<string | null>(null);
  const imageRequest = useRef(0);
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
      TiptapLink.configure({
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
    const currentSrc = selected
      ? String(editor.getAttributes("image").src || "")
      : "";
    setImageTarget({ from, to, selected });
    setSelectedTrackerId(null);
    setTrackers([]);
    setImageOpen(true);
    const requestId = imageRequest.current + 1;
    imageRequest.current = requestId;
    setTrackersLoading(true);
    void api<TrackerRow[]>("/api/trackers")
      .then((rows) => {
        if (imageRequest.current !== requestId) {
          return;
        }
        const withImages = rows.filter((row) => row.image);
        setTrackers(withImages);
        const currentId = trackerIdFromMediaUrl(currentSrc);
        setSelectedTrackerId(
          withImages.find((row) => row._id === currentId)?._id || null,
        );
      })
      .catch((error) => {
        if (imageRequest.current !== requestId) {
          return;
        }
        notifyError(errorMessage(error, "Could not load trackers"));
      })
      .finally(() => {
        if (imageRequest.current === requestId) {
          setTrackersLoading(false);
        }
      });
  };

  const placeImage = (command: "insert" | "update" | "remove") => {
    if (!editor || !imageTarget) {
      return;
    }
    const chain = editor.chain().focus();
    if (imageTarget.selected) {
      chain.setNodeSelection(imageTarget.from);
    } else {
      chain.setTextSelection({ from: imageTarget.from, to: imageTarget.to });
    }
    if (command === "remove") {
      chain.deleteSelection().run();
      setImageOpen(false);
      return;
    }
    const tracker = trackers.find((row) => row._id === selectedTrackerId);
    const src = tracker?.image ? safeImageUrl(tracker.image.url) : "";
    if (!tracker || !src) {
      return;
    }
    if (command === "update") {
      chain.updateAttributes("image", { src, alt: tracker.tag }).run();
    } else {
      chain.setImage({ src, alt: tracker.tag }).run();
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
          sandbox="allow-same-origin"
          srcDoc={previewDocument(value || "")}
        />
      ) : null}
      <Modal
        title="Tracker image"
        open={imageOpen}
        width={560}
        onCancel={() => setImageOpen(false)}
        destroyOnHidden
        footer={
          <Flex justify="space-between">
            {imageTarget?.selected ? (
              <Button danger onClick={() => placeImage("remove")}>
                Remove
              </Button>
            ) : (
              <span />
            )}
            <Flex gap="small">
              <Button onClick={() => setImageOpen(false)}>Cancel</Button>
              <Button
                type="primary"
                disabled={!selectedTrackerId}
                onClick={() =>
                  placeImage(imageTarget?.selected ? "update" : "insert")
                }
              >
                {imageTarget?.selected ? "Update" : "Insert"}
              </Button>
            </Flex>
          </Flex>
        }
      >
        {trackersLoading ? (
          <Flex justify="center" style={{ padding: 24 }}>
            <Spin />
          </Flex>
        ) : trackers.length === 0 ? (
          <Flex vertical gap={8} align="flex-start">
            <Text type="secondary">No tracker images yet.</Text>
            <NextLink href="/trackers" className={css.pickerLink}>
              Tracker Management
            </NextLink>
          </Flex>
        ) : (
          <div className={css.picker}>
            {trackers.map((row) => (
              <button
                key={row._id}
                type="button"
                className={
                  row._id === selectedTrackerId
                    ? `${css.choice} ${css.choiceSelected}`
                    : css.choice
                }
                onClick={() => setSelectedTrackerId(row._id)}
              >
                {row.tag}
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
