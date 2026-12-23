import type { InboxMessagePage } from "@/types";
import type { AccessUser } from "@/lib/access";
import { fail } from "@/lib/result";
import {
  addressText,
  attachmentName,
  attachmentType,
  flaggedFlag,
  isoDate,
  presentMessage,
  seenFlag,
} from "./content";
import {
  MESSAGE_BYTES,
  PAGE_SIZE,
  parseSource,
  readIndex,
  readMailbox,
  readPage,
  readUid,
  withImap,
  withMailbox,
} from "./reader";

export async function listMessages(
  id: string,
  user: AccessUser,
  query: { mailbox?: unknown; page?: unknown },
) {
  const mailbox = readMailbox(query.mailbox) || "INBOX";
  const page = readPage(query.page);
  return withImap(id, user, async (client) => {
    return withMailbox(client, mailbox, async () => {
      const exists =
        client.mailbox && typeof client.mailbox === "object"
          ? client.mailbox.exists
          : 0;
      if (!exists) {
        return {
          ok: true as const,
          page: {
            mailbox,
            page: 1,
            pageSize: PAGE_SIZE,
            total: 0,
            messages: [],
          } satisfies InboxMessagePage,
        };
      }
      const totalPages = Math.max(1, Math.ceil(exists / PAGE_SIZE));
      const current = Math.min(page, totalPages);
      const end = exists - (current - 1) * PAGE_SIZE;
      const start = Math.max(1, end - PAGE_SIZE + 1);
      const fetched = await client.fetchAll(`${start}:${end}`, {
        uid: true,
        flags: true,
        envelope: true,
        internalDate: true,
      });
      const messages = fetched
        .slice()
        .sort((left, right) => right.seq - left.seq)
        .map((message) => ({
          uid: String(message.uid),
          subject: message.envelope?.subject || "",
          from: addressText(message.envelope?.from),
          to: addressText(message.envelope?.to),
          date: isoDate(message.envelope?.date || message.internalDate),
          seen: seenFlag(message.flags),
          flagged: flaggedFlag(message.flags),
        }));
      return {
        ok: true as const,
        page: {
          mailbox,
          page: current,
          pageSize: PAGE_SIZE,
          total: exists,
          messages,
        } satisfies InboxMessagePage,
      };
    });
  });
}

export async function readMessage(
  id: string,
  uidValue: unknown,
  user: AccessUser,
  mailboxValue: unknown,
) {
  const uid = readUid(uidValue);
  const mailbox = readMailbox(mailboxValue) || "INBOX";
  if (uid === null) {
    return fail(400, "Message is invalid");
  }
  return withImap(id, user, async (client) => {
    return withMailbox(client, mailbox, async () => {
      const fetched = await client.fetchOne(
        String(uid),
        { uid: true, flags: true, source: true },
        { uid: true },
      );
      if (!fetched || !fetched.source) {
        return fail(404, "Message not found");
      }
      const parsed = await parseSource(fetched.source);
      if (!parsed.ok) {
        return parsed;
      }
      await client.messageFlagsAdd(String(uid), ["\\Seen"], { uid: true });
      return {
        ok: true as const,
        message: presentMessage(
          String(uid),
          mailbox,
          parsed.parsed,
          true,
          flaggedFlag(fetched.flags),
        ),
      };
    });
  });
}

export async function readAttachment(
  id: string,
  uidValue: unknown,
  indexValue: unknown,
  user: AccessUser,
  mailboxValue: unknown,
) {
  const uid = readUid(uidValue);
  const index = readIndex(indexValue);
  const mailbox = readMailbox(mailboxValue) || "INBOX";
  if (uid === null || index === null) {
    return fail(400, "Attachment is invalid");
  }
  return withImap(id, user, async (client) => {
    return withMailbox(client, mailbox, async () => {
      const fetched = await client.fetchOne(
        String(uid),
        { uid: true, source: true },
        { uid: true },
      );
      if (!fetched || !fetched.source) {
        return fail(404, "Message not found");
      }
      const parsed = await parseSource(fetched.source);
      if (!parsed.ok) {
        return parsed;
      }
      const file = parsed.parsed.attachments[index];
      if (!file) {
        return fail(404, "Attachment not found");
      }
      if ((file.size || file.content.length) > MESSAGE_BYTES) {
        return fail(400, "Attachment is too large");
      }
      return {
        ok: true as const,
        filename: attachmentName(file, index),
        contentType: attachmentType(file.contentType || ""),
        content: file.content,
      };
    });
  });
}
