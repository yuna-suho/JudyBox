import type { UploadFile } from "antd";
import { emailHtmlIsEmpty } from "@/features/email/mail/compose/html";
import {
  ATTACHMENT_BYTES,
  ATTACHMENT_LIMIT,
  ATTACHMENT_TOTAL_BYTES,
} from "@/features/email/mail/compose/limits";
import type { InboxMailbox, InboxMessage } from "@/types";
import type { ComposeValues } from "./types";

export function addressEmail(value: string) {
  const match = value.match(/<([^>]+)>/);
  return (match ? match[1] : value).trim();
}

export function replySubject(subject: string) {
  const text = subject.trim();
  return /^re:/i.test(text) ? text : `Re: ${text}`.trim();
}

export function forwardSubject(subject: string) {
  const text = subject.trim();
  return /^fwd:/i.test(text) ? text : `Fwd: ${text}`.trim();
}

export function quoteMessage(message: InboxMessage) {
  const body = message.html || `<p>${message.text || ""}</p>`;
  return `<p></p><p>On ${message.date || "an earlier date"}, ${message.from || "someone"} wrote:</p><blockquote>${body}</blockquote>`;
}

export function fileListOf(event: { fileList?: UploadFile[] } | UploadFile[]) {
  if (Array.isArray(event)) {
    return event;
  }
  return event.fileList || [];
}

export function attachmentError(files: UploadFile[]) {
  if (files.length > ATTACHMENT_LIMIT) {
    return "Too many attachments";
  }
  let total = 0;
  for (const file of files) {
    const size = file.size || 0;
    if (!size) {
      return "Attachment is empty";
    }
    if (size > ATTACHMENT_BYTES) {
      return "Attachment is too large";
    }
    total += size;
    if (total > ATTACHMENT_TOTAL_BYTES) {
      return "Attachments are too large";
    }
  }
  return "";
}

export function folderTitle(box: InboxMailbox) {
  if (box.kind !== "custom" || box.depth === 0) {
    return box.label;
  }
  return box.path.split(box.delimiter || "/").join(" / ");
}

export function composeDirty(values: Partial<ComposeValues>) {
  return Boolean(
    values.to?.trim() ||
      values.subject?.trim() ||
      !emailHtmlIsEmpty(values.html || "") ||
      (values.attachments && values.attachments.length > 0),
  );
}

export async function downloadFile(path: string, filename: string) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error("Could not download the attachment");
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function appendAttachments(body: FormData, files?: UploadFile[]) {
  for (const file of files || []) {
    if (file.originFileObj) {
      body.append("attachment", file.originFileObj, file.name);
    }
  }
}

export async function restoreAttachments(
  accountId: string,
  mailbox: string,
  uid: string | number,
  next: InboxMessage,
) {
  const files: UploadFile[] = [];
  const query = new URLSearchParams({ mailbox });
  for (const file of next.attachments.filter((item) => !item.inline)) {
    const response = await fetch(
      `/api/email/accounts/${accountId}/messages/${uid}/attachments/${file.index}?${query.toString()}`,
    );
    if (!response.ok) {
      continue;
    }
    const blob = await response.blob();
    const restored = new File([blob], file.filename, {
      type: file.contentType,
    });
    files.push({
      uid: `${file.index}`,
      name: file.filename,
      status: "done",
      size: file.size,
      originFileObj: restored as UploadFile["originFileObj"],
    });
  }
  return files;
}
