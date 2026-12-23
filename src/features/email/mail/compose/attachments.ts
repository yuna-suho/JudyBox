import { emailHtmlMarkup } from "@/features/email/mail/compose/html";
import { extractInlineImages } from "@/features/email/mail/compose/inline";
import {
  ATTACHMENT_BYTES,
  ATTACHMENT_LIMIT,
  ATTACHMENT_TOTAL_BYTES,
} from "@/features/email/mail/compose/limits";
import { fail, type Failure } from "@/lib/result";

export const SUBJECT_LIMIT = 200;
const BODY_LIMIT = 50000;
const HTML_PAYLOAD_LIMIT = 30 * 1024 * 1024;
export const RECIPIENT_LIMIT = 20;

export type MailAttachment = {
  filename: string;
  contentType: string;
  content: Buffer;
  cid?: string;
  inline?: boolean;
};

export function readRecipients(value: unknown) {
  if (typeof value !== "string") {
    return [];
  }
  const seen = new Set<string>();
  const recipients: string[] = [];
  for (const part of value.split(/[,;\n]/)) {
    const email = part.trim().toLowerCase();
    if (!email || seen.has(email)) {
      continue;
    }
    seen.add(email);
    recipients.push(email);
  }
  return recipients;
}

export function fromAddress(name: string, email: string) {
  return name ? { name, address: email } : email;
}

function attachmentName(name: string) {
  const base = name.split(/[/\\]/).pop()?.replace(/[\u0000-\u001f"]/g, "").trim() || "";
  if (!base || base === "." || base === "..") {
    return "";
  }
  return base.slice(0, 180);
}

function attachmentType(value: string) {
  const type = value.trim().toLowerCase();
  if (!type || type.length > 120 || /[\r\n;]/.test(type)) {
    return "application/octet-stream";
  }
  return type;
}

export async function readAttachments(files: File[]): Promise<
  Failure | { ok: true; attachments: MailAttachment[] }
> {
  if (files.length > ATTACHMENT_LIMIT) {
    return fail(400, "Too many attachments");
  }
  let total = 0;
  const attachments: MailAttachment[] = [];
  for (const file of files) {
    if (!file.size) {
      return fail(400, "Attachment is empty");
    }
    if (file.size > ATTACHMENT_BYTES) {
      return fail(400, "Attachment is too large");
    }
    total += file.size;
    if (total > ATTACHMENT_TOTAL_BYTES) {
      return fail(400, "Attachments are too large");
    }
    const filename = attachmentName(file.name || "");
    if (!filename) {
      return fail(400, "Attachment name is invalid");
    }
    attachments.push({
      filename,
      contentType: attachmentType(file.type || ""),
      content: Buffer.from(await file.arrayBuffer()),
    });
  }
  return { ok: true, attachments };
}

export function htmlTooLong(htmlInput: string, html: string) {
  return (
    htmlInput.length > HTML_PAYLOAD_LIMIT ||
    html.length > HTML_PAYLOAD_LIMIT ||
    emailHtmlMarkup(htmlInput).length > BODY_LIMIT ||
    emailHtmlMarkup(html).length > BODY_LIMIT
  );
}

export function withInlineImages(
  html: string,
  files: MailAttachment[],
): Failure | { ok: true; html: string; attachments: MailAttachment[] } {
  const extracted = extractInlineImages(html);
  if (!extracted.ok) {
    return extracted;
  }
  const attachments = [...extracted.attachments, ...files];
  if (attachments.length > ATTACHMENT_LIMIT) {
    return fail(400, "Too many attachments");
  }
  let total = 0;
  for (const file of attachments) {
    total += file.content.length;
    if (total > ATTACHMENT_TOTAL_BYTES) {
      return fail(400, "Attachments are too large");
    }
  }
  return { ok: true, html: extracted.html, attachments };
}

export function mailAttachments(files: MailAttachment[]) {
  return files.map((file) => ({
    filename: file.filename,
    content: file.content,
    contentType: file.contentType,
    cid: file.cid || undefined,
    contentDisposition: file.inline
      ? ("inline" as const)
      : ("attachment" as const),
  }));
}
