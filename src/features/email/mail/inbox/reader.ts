import type { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import type { AccessUser } from "@/lib/access";
import { fail, type Failure } from "@/lib/result";
import {
  closeImapClient,
  createImapClient,
  describeImapError,
  loadOwnedImap,
} from "@/features/email/accounts/imap";

const MAILBOX_LIMIT = 300;
export const PAGE_SIZE = 10;
export const MESSAGE_BYTES = 25 * 1024 * 1024;
const UID_LIMIT = 100;
const FOLDER_NAME_LIMIT = 100;

export function readMailbox(value: unknown) {
  const mailbox = typeof value === "string" ? value.trim() : "";
  if (!mailbox || mailbox.length > MAILBOX_LIMIT || /[\u0000-\u001f]/.test(mailbox)) {
    return "";
  }
  return mailbox;
}

export function readUid(value: unknown) {
  const uid =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim()
        ? Number(value)
        : Number.NaN;
  if (!Number.isInteger(uid) || uid < 1) {
    return null;
  }
  return uid;
}

export function readPage(value: unknown) {
  const page =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim()
        ? Number(value)
        : 1;
  if (!Number.isInteger(page) || page < 1) {
    return 1;
  }
  return page;
}

export function readIndex(value: unknown) {
  const index =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim()
        ? Number(value)
        : Number.NaN;
  if (!Number.isInteger(index) || index < 0) {
    return null;
  }
  return index;
}

export function readUids(value: unknown) {
  if (!Array.isArray(value) || value.length === 0 || value.length > UID_LIMIT) {
    return null;
  }
  const uids: number[] = [];
  const seen = new Set<number>();
  for (const item of value) {
    const uid = readUid(item);
    if (uid === null) {
      return null;
    }
    if (!seen.has(uid)) {
      seen.add(uid);
      uids.push(uid);
    }
  }
  return uids;
}

export function uidRange(uids: number[]) {
  return uids.join(",");
}

export function readFolderName(value: unknown) {
  const name = typeof value === "string" ? value.trim() : "";
  if (
    !name ||
    name.length > FOLDER_NAME_LIMIT ||
    /[\u0000-\u001f]/.test(name) ||
    name.toUpperCase() === "INBOX"
  ) {
    return "";
  }
  return name;
}

export async function withMailbox<T>(
  client: ImapFlow,
  mailbox: string,
  work: () => Promise<T>,
) {
  const lock = await client.getMailboxLock(mailbox);
  try {
    return await work();
  } finally {
    lock.release();
  }
}

function imapFailed(error: unknown, fallback: string) {
  const known = describeImapError(error);
  if (known) {
    return fail(400, known);
  }
  console.error("IMAP request failed", error);
  return fail(400, fallback);
}

export async function withImap<T>(
  id: string,
  user: AccessUser,
  work: (client: ImapFlow) => Promise<T | Failure>,
  fallback = "Could not read the mailbox",
) {
  const loaded = await loadOwnedImap(id, user);
  if (!loaded.ok) {
    return loaded;
  }
  const client = createImapClient(loaded.server);
  try {
    await client.connect();
    return await work(client);
  } catch (error) {
    return imapFailed(error, fallback);
  } finally {
    await closeImapClient(client);
  }
}

export async function parseSource(source: Buffer) {
  if (source.length > MESSAGE_BYTES) {
    return fail(400, "Message is too large");
  }
  return { ok: true as const, parsed: await simpleParser(source) };
}
