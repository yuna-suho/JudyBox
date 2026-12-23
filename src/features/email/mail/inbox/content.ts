import type { MessageAddressObject } from "imapflow";
import type { Attachment, ParsedMail } from "mailparser";
import type { InboxAttachment, InboxMessage } from "@/types";
import {
  rewriteCidImages,
  sanitizeInboxHtml,
} from "@/features/email/mail/inbox/html";

const INLINE_IMAGE_BYTES = 5 * 1024 * 1024;
const INLINE_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

export function addressText(list?: MessageAddressObject[]) {
  if (!list || list.length === 0) {
    return "";
  }
  return list
    .map((item) => {
      const address = item.address || "";
      const name = item.name || "";
      if (name && address) {
        return `${name} <${address}>`;
      }
      return name || address;
    })
    .filter(Boolean)
    .join(", ");
}

export function isoDate(value?: Date | string | null) {
  if (!value) {
    return "";
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toISOString();
}

export function seenFlag(flags?: Set<string>) {
  if (!flags) {
    return false;
  }
  return [...flags].some((flag) => flag.toLowerCase() === "\\seen");
}

export function flaggedFlag(flags?: Set<string>) {
  if (!flags) {
    return false;
  }
  return [...flags].some((flag) => flag.toLowerCase() === "\\flagged");
}

export function attachmentName(file: Attachment, index: number) {
  const name = (file.filename || "").split(/[/\\]/).pop()?.trim() || "";
  return name || `attachment-${index + 1}`;
}

export function attachmentType(value: string) {
  const type = value.trim().toLowerCase();
  if (!type || type.length > 120 || /[\r\n;]/.test(type)) {
    return "application/octet-stream";
  }
  return type;
}

function presentAttachments(files: Attachment[]): InboxAttachment[] {
  return files.map((file, index) => ({
    index,
    filename: attachmentName(file, index),
    contentType: attachmentType(file.contentType || ""),
    size: file.size || file.content?.length || 0,
    inline: file.related === true,
  }));
}

function htmlBody(parsed: ParsedMail) {
  if (typeof parsed.html === "string" && parsed.html.trim()) {
    return parsed.html;
  }
  if (typeof parsed.textAsHtml === "string" && parsed.textAsHtml.trim()) {
    return parsed.textAsHtml;
  }
  return "";
}

function inlineImages(files: Attachment[]) {
  return files
    .filter((file) => {
      const type = attachmentType(file.contentType || "");
      return (
        Boolean(file.cid) &&
        INLINE_IMAGE_TYPES.has(type) &&
        (file.size || file.content.length) <= INLINE_IMAGE_BYTES
      );
    })
    .map((file) => ({
      cid: file.cid || "",
      mimeType: attachmentType(file.contentType || ""),
      content: file.content,
    }));
}

export function presentMessage(
  uid: string,
  mailbox: string,
  parsed: ParsedMail,
  seen: boolean,
  flagged: boolean,
): InboxMessage {
  const html = rewriteCidImages(
    sanitizeInboxHtml(htmlBody(parsed)),
    inlineImages(parsed.attachments || []),
  );
  return {
    uid,
    mailbox,
    subject: parsed.subject || "",
    from: parsed.from?.text || "",
    to: parsed.to
      ? Array.isArray(parsed.to)
        ? parsed.to.map((item) => item.text).join(", ")
        : parsed.to.text
      : "",
    cc: parsed.cc
      ? Array.isArray(parsed.cc)
        ? parsed.cc.map((item) => item.text).join(", ")
        : parsed.cc.text
      : "",
    date: isoDate(parsed.date),
    seen,
    flagged,
    text: parsed.text || "",
    html,
    attachments: presentAttachments(parsed.attachments || []),
  };
}
