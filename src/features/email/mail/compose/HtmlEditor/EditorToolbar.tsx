"use client";

import {
  BoldOutlined,
  FileImageOutlined,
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
import { Button, Segmented, Tag } from "antd";
import { countTrackerImages } from "@/features/email/mail/compose/html";
import type { ReactNode } from "react";
import type { HtmlEditorState } from "./useHtmlEditor";
import css from "./index.module.css";

function ToolButton({
  active,
  icon,
  label,
  disabled,
  onClick,
}: {
  active?: boolean;
  icon: ReactNode;
  label?: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      size="small"
      type={active ? "primary" : "text"}
      icon={icon}
      aria-label={label}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    />
  );
}

export default function EditorToolbar({
  state,
  html,
  onOpenTracker,
}: {
  state: HtmlEditorState;
  html: string;
  onOpenTracker: () => void;
}) {
  const { editor, active, mode, setMode, setLink, openImage } = state;
  const disabled = !editor;
  const hasTracker = countTrackerImages(html) > 0;
  return (
    <div className={css.bar}>
      <div className={css.tools}>
        <ToolButton
          active={active.bold}
          icon={<BoldOutlined />}
          disabled={disabled}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        />
        <ToolButton
          active={active.italic}
          icon={<ItalicOutlined />}
          disabled={disabled}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        />
        <ToolButton
          active={active.underline}
          icon={<UnderlineOutlined />}
          disabled={disabled}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        />
        <ToolButton
          active={active.strike}
          icon={<StrikethroughOutlined />}
          disabled={disabled}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        />
        <ToolButton
          active={active.bulletList}
          icon={<UnorderedListOutlined />}
          disabled={disabled}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        />
        <ToolButton
          active={active.orderedList}
          icon={<OrderedListOutlined />}
          disabled={disabled}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        />
        <ToolButton
          active={active.link}
          icon={<LinkOutlined />}
          disabled={disabled}
          onClick={setLink}
        />
        <ToolButton
          active={active.image}
          icon={<PictureOutlined />}
          label="Image"
          disabled={disabled}
          onClick={openImage}
        />
        <ToolButton
          active={active.tracker}
          icon={<FileImageOutlined />}
          label="Tracker image"
          disabled={disabled}
          onClick={onOpenTracker}
        />
        <ToolButton
          icon={<UndoOutlined />}
          disabled={disabled}
          onClick={() => editor?.chain().focus().undo().run()}
        />
        <ToolButton
          icon={<RedoOutlined />}
          disabled={disabled}
          onClick={() => editor?.chain().focus().redo().run()}
        />
      </div>
      <div className={css.trackerStatus}>
        <Tag color={hasTracker ? "green" : "default"}>
          {hasTracker ? "Tracker inserted" : "No tracker"}
        </Tag>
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
  );
}
