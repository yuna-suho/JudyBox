import type { Types } from "mongoose";
import type { AccessUser } from "@/lib/access";
import { ownsRecord } from "@/lib/access";
import { fail } from "@/lib/result";
import { closeImapClient, createImapClient } from "@/features/email/accounts/imap";
import ImapSettings from "@/models/ImapSettings";
import LocalMail, { type LocalMailFolder } from "@/models/LocalMail";
import SmtpSettings from "@/models/SmtpSettings";
import { appendImapMessage, specialMailbox } from "./imapStore";
import type { StoredMessage } from "./storeTypes";

export type { StoredAttachment, StoredMessage } from "./storeTypes";
export { appendImapMessage, buildRawMessage } from "./imapStore";

export async function saveLocalMessage(
  smtpId: string,
  user: AccessUser,
  folder: LocalMailFolder,
  message: StoredMessage,
  replaceId?: string,
) {
  const smtp = await SmtpSettings.findById(smtpId);
  if (!smtp || !ownsRecord(smtp.owner, user)) {
    return fail(404, "Account not found");
  }
  const payload = {
    owner: smtp.owner,
    smtpId: smtp._id,
    folder,
    fromName: message.fromName,
    fromEmail: message.fromEmail,
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
    attachments: message.attachments,
    updatedAt: new Date(),
  };
  if (replaceId) {
    const existing = await LocalMail.findById(replaceId);
    if (
      existing &&
      String(existing.smtpId) === String(smtp._id) &&
      ownsRecord(existing.owner, user)
    ) {
      existing.set(payload);
      await existing.save();
      return { ok: true as const, id: String(existing._id) };
    }
  }
  const created = await LocalMail.create({
    ...payload,
    createdAt: new Date(),
  });
  return { ok: true as const, id: String(created._id) };
}

export async function storeOutgoingMessage(
  smtpId: string,
  user: AccessUser,
  kind: "sent" | "drafts",
  message: StoredMessage,
  replaceId?: string,
) {
  const imap = await ImapSettings.findOne({ sender: smtpId as unknown as Types.ObjectId });
  if (imap?.enabled) {
    return appendImapMessage(
      String(imap._id),
      user,
      kind,
      message,
      replaceId,
    );
  }
  return saveLocalMessage(smtpId, user, kind, message, replaceId);
}

export async function deleteStoredDraft(
  smtpId: string,
  user: AccessUser,
  draftId: string,
) {
  if (!draftId) {
    return;
  }
  const imap = await ImapSettings.findOne({ sender: smtpId });
  if (imap?.enabled && /^\d+$/.test(draftId)) {
    const client = createImapClient(imap);
    try {
      await client.connect();
      const mailbox = await specialMailbox(client, "drafts");
      if (mailbox) {
        const lock = await client.getMailboxLock(mailbox);
        try {
          await client.messageDelete(draftId, { uid: true });
        } finally {
          lock.release();
        }
      }
    } catch (error) {
      console.error("Could not delete the IMAP draft", error);
    } finally {
      await closeImapClient(client);
    }
  }
  try {
    const local = await LocalMail.findById(draftId);
    if (
      local &&
      String(local.smtpId) === smtpId &&
      ownsRecord(local.owner, user)
    ) {
      await local.deleteOne();
    }
  } catch {
    // Local draft ids are ObjectIds; IMAP uids are ignored here.
  }
}
