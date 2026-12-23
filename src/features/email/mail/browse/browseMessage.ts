import type { InboxMessage } from "@/types";
import type { AccessUser } from "@/lib/access";
import { ownsRecord } from "@/lib/access";
import { fail } from "@/lib/result";
import { readAttachment, readMessage } from "@/features/email/mail/inbox";
import { sanitizeEmailHtml, emailHtmlText } from "@/features/email/mail/compose/html";
import { rewriteCidImages } from "@/features/email/mail/inbox/html";
import { loadEmailAccount } from "@/features/email/accounts/server";
import LocalMail from "@/models/LocalMail";
import { localMailboxPath } from "./local";
export async function readAccountMessage(
  id: string,
  messageId: string,
  user: AccessUser,
  mailbox: unknown,
) {
  const loaded = await loadEmailAccount(id, user);
  if (!loaded.ok) {
    return loaded;
  }
  if (loaded.imap?.enabled) {
    return readMessage(String(loaded.imap._id), messageId, user, mailbox);
  }
  if (!loaded.smtp) {
    return fail(400, "Enable IMAP before reading mail");
  }
  const row = await LocalMail.findById(messageId);
  if (
    !row ||
    String(row.smtpId) !== String(loaded.smtp._id) ||
    !ownsRecord(row.owner, user)
  ) {
    return fail(404, "Message not found");
  }
  const sanitized = sanitizeEmailHtml(row.html);
  const html = rewriteCidImages(
    sanitized,
    row.attachments
      .filter((file) => file.inline && file.cid && file.content)
      .map((file) => ({
        cid: file.cid || "",
        mimeType: file.contentType,
        content: file.content,
      })),
  );
  const message: InboxMessage = {
    uid: String(row._id),
    mailbox: localMailboxPath(row.folder),
    subject: row.subject,
    from: row.fromName ? `${row.fromName} <${row.fromEmail}>` : row.fromEmail,
    to: row.to,
    cc: "",
    date: row.updatedAt.toISOString(),
    seen: true,
    flagged: false,
    text: row.text || emailHtmlText(html),
    html,
    attachments: row.attachments.map((file, index) => ({
      index,
      filename: file.filename,
      contentType: file.contentType,
      size: file.content?.length || 0,
      inline: Boolean(file.inline),
    })),
  };
  return { ok: true as const, message };
}

export async function readAccountAttachment(
  id: string,
  messageId: string,
  indexValue: unknown,
  user: AccessUser,
  mailbox: unknown,
) {
  const loaded = await loadEmailAccount(id, user);
  if (!loaded.ok) {
    return loaded;
  }
  if (loaded.imap?.enabled) {
    return readAttachment(
      String(loaded.imap._id),
      messageId,
      indexValue,
      user,
      mailbox,
    );
  }
  if (!loaded.smtp) {
    return fail(400, "Enable IMAP before reading mail");
  }
  const index =
    typeof indexValue === "string" ? Number(indexValue) : Number(indexValue);
  const row = await LocalMail.findById(messageId);
  if (
    !row ||
    String(row.smtpId) !== String(loaded.smtp._id) ||
    !ownsRecord(row.owner, user)
  ) {
    return fail(404, "Message not found");
  }
  const file = row.attachments[index];
  if (!file) {
    return fail(404, "Attachment not found");
  }
  return {
    ok: true as const,
    filename: file.filename,
    contentType: file.contentType,
    content: file.content,
  };
}
