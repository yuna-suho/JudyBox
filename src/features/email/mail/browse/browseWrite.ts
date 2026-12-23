import type { AccessUser } from "@/lib/access";
import { asRecord, fail } from "@/lib/result";
import {
  createMailbox,
  deleteMailbox,
  deleteMessages,
  moveMessages,
  renameMailbox,
  setMessageFlags,
} from "@/features/email/mail/inbox";
import { loadEmailAccount } from "@/features/email/accounts/server";
import LocalMail from "@/models/LocalMail";
import { localFolder, localOwnerFilter, readIds, requireImap } from "./local";

export async function setAccountMessageFlags(
  id: string,
  user: AccessUser,
  body: unknown,
) {
  const imap = await requireImap(id, user);
  if (!imap.ok) {
    return imap;
  }
  return setMessageFlags(imap.imapId, user, asRecord(body));
}

export async function moveAccountMessages(
  id: string,
  user: AccessUser,
  body: unknown,
) {
  const loaded = await loadEmailAccount(id, user);
  if (!loaded.ok) {
    return loaded;
  }
  const input = asRecord(body);
  if (loaded.imap?.enabled) {
    return moveMessages(String(loaded.imap._id), user, input);
  }
  if (!loaded.smtp) {
    return fail(400, "Enable IMAP before reading mail");
  }
  const source = localFolder(
    typeof input.mailbox === "string" ? input.mailbox : "",
  );
  const destination = localFolder(
    typeof input.destination === "string" ? input.destination : "",
  );
  const ids = readIds(input.uids);
  if (!source) {
    return fail(400, "Folder is required");
  }
  if (!destination) {
    return fail(400, "Choose a folder");
  }
  if (destination === source) {
    return fail(400, "Choose a different folder");
  }
  if (ids.length === 0) {
    return fail(400, "Choose at least one message");
  }
  const result = await LocalMail.updateMany(
    {
      _id: { $in: ids },
      smtpId: loaded.smtp._id,
      folder: source,
      ...localOwnerFilter(user, loaded.smtp.owner),
    },
    { $set: { folder: destination, updatedAt: new Date() } },
  );
  if (!result.matchedCount) {
    return fail(404, "Message not found");
  }
  return { ok: true as const };
}

export async function deleteAccountMessages(
  id: string,
  user: AccessUser,
  body: unknown,
) {
  const loaded = await loadEmailAccount(id, user);
  if (!loaded.ok) {
    return loaded;
  }
  const input = asRecord(body);
  if (loaded.imap?.enabled) {
    return deleteMessages(String(loaded.imap._id), user, input);
  }
  if (!loaded.smtp) {
    return fail(400, "Enable IMAP before reading mail");
  }
  const ids = readIds(input.uids);
  if (ids.length === 0) {
    return fail(400, "Choose at least one message");
  }
  const folder = localFolder(
    typeof input.mailbox === "string" ? input.mailbox : "",
  );
  if (!folder) {
    return fail(400, "Folder is required");
  }
  const filter = {
    _id: { $in: ids },
    smtpId: loaded.smtp._id,
    folder,
    ...localOwnerFilter(user, loaded.smtp.owner),
  };
  if (folder !== "trash") {
    const moved = await LocalMail.updateMany(filter, {
      $set: { folder: "trash", updatedAt: new Date() },
    });
    if (!moved.matchedCount) {
      return fail(404, "Message not found");
    }
    return { ok: true as const };
  }
  const result = await LocalMail.deleteMany(filter);
  if (!result.deletedCount) {
    return fail(404, "Message not found");
  }
  return { ok: true as const };
}

export async function createAccountMailbox(
  id: string,
  user: AccessUser,
  body: unknown,
) {
  const imap = await requireImap(id, user);
  if (!imap.ok) {
    return imap;
  }
  return createMailbox(imap.imapId, user, asRecord(body));
}

export async function renameAccountMailbox(
  id: string,
  user: AccessUser,
  body: unknown,
) {
  const imap = await requireImap(id, user);
  if (!imap.ok) {
    return imap;
  }
  return renameMailbox(imap.imapId, user, asRecord(body));
}

export async function deleteAccountMailbox(
  id: string,
  user: AccessUser,
  body: unknown,
) {
  const loaded = await loadEmailAccount(id, user);
  if (!loaded.ok) {
    return loaded;
  }
  const input = asRecord(body);
  if (loaded.imap?.enabled) {
    return deleteMailbox(String(loaded.imap._id), user, input);
  }
  if (!loaded.smtp) {
    return fail(400, "Enable IMAP before reading mail");
  }
  if (input.empty !== true) {
    return fail(400, "This folder cannot be deleted");
  }
  const folder = localFolder(typeof input.path === "string" ? input.path : "");
  if (folder !== "trash") {
    return fail(400, "Only Trash can be emptied");
  }
  await LocalMail.deleteMany({
    smtpId: loaded.smtp._id,
    folder: "trash",
    ...localOwnerFilter(user, loaded.smtp.owner),
  });
  return { ok: true as const };
}
