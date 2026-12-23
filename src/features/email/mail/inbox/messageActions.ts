import type { AccessUser } from "@/lib/access";
import { fail } from "@/lib/result";
import { findBox, specialKind, trashPath } from "./folders";
import { readMailbox, readUids, uidRange, withImap, withMailbox } from "./reader";

export async function setMessageFlags(
  id: string,
  user: AccessUser,
  body: { mailbox?: unknown; uids?: unknown; seen?: unknown; flagged?: unknown },
) {
  const mailbox = readMailbox(body.mailbox) || "INBOX";
  const uids = readUids(body.uids);
  if (!uids) {
    return fail(400, "Choose at least one message");
  }
  if (typeof body.seen !== "boolean" && typeof body.flagged !== "boolean") {
    return fail(400, "Choose a flag to update");
  }
  return withImap(
    id,
    user,
    async (client) => {
      return withMailbox(client, mailbox, async () => {
        const range = uidRange(uids);
        if (body.seen === true) {
          await client.messageFlagsAdd(range, ["\\Seen"], { uid: true });
        }
        if (body.seen === false) {
          await client.messageFlagsRemove(range, ["\\Seen"], { uid: true });
        }
        if (body.flagged === true) {
          await client.messageFlagsAdd(range, ["\\Flagged"], { uid: true });
        }
        if (body.flagged === false) {
          await client.messageFlagsRemove(range, ["\\Flagged"], { uid: true });
        }
        return { ok: true as const };
      });
    },
    "Could not update the messages",
  );
}

export async function moveMessages(
  id: string,
  user: AccessUser,
  body: { mailbox?: unknown; uids?: unknown; destination?: unknown },
) {
  const mailbox = readMailbox(body.mailbox) || "INBOX";
  const destination = readMailbox(body.destination);
  const uids = readUids(body.uids);
  if (!uids) {
    return fail(400, "Choose at least one message");
  }
  if (!destination) {
    return fail(400, "Choose a folder");
  }
  if (destination === mailbox) {
    return fail(400, "Choose a different folder");
  }
  return withImap(
    id,
    user,
    async (client) => {
      return withMailbox(client, mailbox, async () => {
        const moved = await client.messageMove(uidRange(uids), destination, {
          uid: true,
        });
        if (moved === false) {
          return fail(400, "Could not move the messages");
        }
        return { ok: true as const };
      });
    },
    "Could not move the messages",
  );
}

export async function deleteMessages(
  id: string,
  user: AccessUser,
  body: { mailbox?: unknown; uids?: unknown },
) {
  const mailbox = readMailbox(body.mailbox) || "INBOX";
  const uids = readUids(body.uids);
  if (!uids) {
    return fail(400, "Choose at least one message");
  }
  return withImap(
    id,
    user,
    async (client) => {
      const trash = await trashPath(client);
      const current = await findBox(client, mailbox);
      const inTrash =
        (current && specialKind(current) === "trash") ||
        (trash && trash === mailbox);
      if (!inTrash && trash && trash !== mailbox) {
        return withMailbox(client, mailbox, async () => {
          const moved = await client.messageMove(uidRange(uids), trash, {
            uid: true,
          });
          if (moved === false) {
            return fail(400, "Could not delete the messages");
          }
          return { ok: true as const };
        });
      }
      return withMailbox(client, mailbox, async () => {
        await client.messageDelete(uidRange(uids), { uid: true });
        return { ok: true as const };
      });
    },
    "Could not delete the messages",
  );
}
