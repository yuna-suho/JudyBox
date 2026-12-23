import type { Types } from "mongoose";
import type { InboxMailbox } from "@/types";
import type { AccessUser } from "@/lib/access";
import { fail } from "@/lib/result";
import { loadEmailAccount } from "@/features/email/accounts/server";
import type { LocalMailFolder } from "@/models/LocalMail";

export const PAGE_SIZE = 10;

export function localFolder(path: string): LocalMailFolder | "" {
  if (path === "Drafts") {
    return "drafts";
  }
  if (path === "Trash") {
    return "trash";
  }
  if (path === "Sent") {
    return "sent";
  }
  return "";
}

export function localMailboxPath(folder: LocalMailFolder) {
  if (folder === "drafts") {
    return "Drafts";
  }
  if (folder === "trash") {
    return "Trash";
  }
  return "Sent";
}

export function localOwnerFilter(user: AccessUser, owner?: Types.ObjectId) {
  return user.role === "admin" ? {} : { owner };
}

export function localMailboxes(
  sent: number,
  drafts: number,
  trash: number,
): InboxMailbox[] {
  return [
    {
      path: "Sent",
      name: "Sent",
      label: "Sent",
      specialUse: "\\Sent",
      kind: "sent",
      delimiter: "/",
      depth: 0,
      messages: sent,
      unseen: 0,
    },
    {
      path: "Drafts",
      name: "Drafts",
      label: "Drafts",
      specialUse: "\\Drafts",
      kind: "drafts",
      delimiter: "/",
      depth: 0,
      messages: drafts,
      unseen: 0,
    },
    {
      path: "Trash",
      name: "Trash",
      label: "Trash",
      specialUse: "\\Trash",
      kind: "trash",
      delimiter: "/",
      depth: 0,
      messages: trash,
      unseen: 0,
    },
  ];
}

export function readIds(value: unknown) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 100) {
    return [];
  }
  return value
    .filter((item): item is string => typeof item === "string" && Boolean(item.trim()))
    .map((item) => item.trim());
}

export async function requireImap(id: string, user: AccessUser) {
  const loaded = await loadEmailAccount(id, user);
  if (!loaded.ok) {
    return loaded;
  }
  if (!loaded.imap?.enabled) {
    return fail(400, "Enable IMAP to manage this mailbox");
  }
  return { ok: true as const, imapId: String(loaded.imap._id), loaded };
}
