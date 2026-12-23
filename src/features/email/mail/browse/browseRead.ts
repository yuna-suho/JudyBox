import type { InboxMessagePage } from "@/types";
import type { AccessUser } from "@/lib/access";
import { fail } from "@/lib/result";
import { listMailboxes, listMessages } from "@/features/email/mail/inbox";
import { loadEmailAccount } from "@/features/email/accounts/server";
import LocalMail, { type LocalMailFolder } from "@/models/LocalMail";
import {
  PAGE_SIZE,
  localFolder,
  localMailboxPath,
  localMailboxes,
  localOwnerFilter,
} from "./local";

export async function listAccountMailboxes(id: string, user: AccessUser) {
  const loaded = await loadEmailAccount(id, user);
  if (!loaded.ok) {
    return loaded;
  }
  if (loaded.imap?.enabled) {
    return listMailboxes(String(loaded.imap._id), user);
  }
  if (!loaded.smtp) {
    return fail(400, "Enable IMAP before reading mail");
  }
  const owner = localOwnerFilter(user, loaded.smtp.owner);
  const [sent, drafts, trash] = await Promise.all([
    LocalMail.countDocuments({ smtpId: loaded.smtp._id, folder: "sent", ...owner }),
    LocalMail.countDocuments({
      smtpId: loaded.smtp._id,
      folder: "drafts",
      ...owner,
    }),
    LocalMail.countDocuments({
      smtpId: loaded.smtp._id,
      folder: "trash",
      ...owner,
    }),
  ]);
  return { ok: true as const, mailboxes: localMailboxes(sent, drafts, trash) };
}

export async function listAccountMessages(
  id: string,
  user: AccessUser,
  query: { mailbox?: unknown; page?: unknown },
) {
  const loaded = await loadEmailAccount(id, user);
  if (!loaded.ok) {
    return loaded;
  }
  if (loaded.imap?.enabled) {
    return listMessages(String(loaded.imap._id), user, query);
  }
  if (!loaded.smtp) {
    return fail(400, "Enable IMAP before reading mail");
  }
  const mailbox = typeof query.mailbox === "string" ? query.mailbox : "Sent";
  const folder: LocalMailFolder = localFolder(mailbox) || "sent";
  const pageValue =
    typeof query.page === "string" ? Number(query.page) : Number(query.page);
  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const filter = {
    smtpId: loaded.smtp._id,
    folder,
    ...localOwnerFilter(user, loaded.smtp.owner),
  };
  const total = await LocalMail.countDocuments(filter);
  const rows = await LocalMail.find(filter)
    .sort({ updatedAt: -1, _id: -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE);
  const result: InboxMessagePage = {
    mailbox: localMailboxPath(folder),
    page,
    pageSize: PAGE_SIZE,
    total,
    messages: rows.map((row) => ({
      uid: String(row._id),
      subject: row.subject,
      from: row.fromName
        ? `${row.fromName} <${row.fromEmail}>`
        : row.fromEmail,
      to: row.to,
      date: row.updatedAt.toISOString(),
      seen: true,
      flagged: false,
    })),
  };
  return { ok: true as const, page: result };
}

