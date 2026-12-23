import type { AccessUser } from "@/lib/access";
import { fail } from "@/lib/result";
import { findBox, specialKind } from "./folders";
import { readFolderName, readMailbox, withImap, withMailbox } from "./reader";

export async function createMailbox(
  id: string,
  user: AccessUser,
  body: { name?: unknown; parent?: unknown },
) {
  const name = readFolderName(body.name);
  const parent = typeof body.parent === "string" ? readMailbox(body.parent) : "";
  if (!name) {
    return fail(400, "Folder name is required");
  }
  if (name.includes("/") || name.includes(".")) {
    return fail(400, "Folder name is invalid");
  }
  return withImap(
    id,
    user,
    async (client) => {
      let path = name;
      if (parent) {
        const box = await findBox(client, parent);
        if (!box) {
          return fail(404, "Folder not found");
        }
        path = `${parent}${box.delimiter || "/"}${name}`;
      }
      await client.mailboxCreate(path);
      try {
        await client.mailboxSubscribe(path);
      } catch (error) {
        console.error("IMAP folder subscribe failed", error);
      }
      return { ok: true as const, path };
    },
    "Could not create the folder",
  );
}

export async function renameMailbox(
  id: string,
  user: AccessUser,
  body: { path?: unknown; name?: unknown },
) {
  const path = readMailbox(body.path);
  const name = readFolderName(body.name);
  if (!path) {
    return fail(400, "Folder is required");
  }
  if (!name) {
    return fail(400, "Folder name is required");
  }
  if (name.includes("/") || name.includes(".")) {
    return fail(400, "Folder name is invalid");
  }
  return withImap(
    id,
    user,
    async (client) => {
      const box = await findBox(client, path);
      if (!box) {
        return fail(404, "Folder not found");
      }
      if (specialKind(box) !== "custom" || path.toUpperCase() === "INBOX") {
        return fail(400, "This folder cannot be renamed");
      }
      const delimiter = box.delimiter || "/";
      const parts = path.split(delimiter);
      parts[parts.length - 1] = name;
      const next = parts.join(delimiter);
      await client.mailboxRename(path, next);
      return { ok: true as const, path: next };
    },
    "Could not rename the folder",
  );
}

export async function deleteMailbox(
  id: string,
  user: AccessUser,
  body: { path?: unknown; empty?: unknown },
) {
  const path = readMailbox(body.path);
  if (!path) {
    return fail(400, "Folder is required");
  }
  return withImap(
    id,
    user,
    async (client) => {
      const box = await findBox(client, path);
      if (!box) {
        return fail(404, "Folder not found");
      }
      if (body.empty === true) {
        if (specialKind(box) !== "trash") {
          return fail(400, "Only Trash can be emptied");
        }
        return withMailbox(client, path, async () => {
          const exists =
            client.mailbox && typeof client.mailbox === "object"
              ? client.mailbox.exists
              : 0;
          if (exists) {
            await client.messageDelete("1:*");
          }
          return { ok: true as const };
        });
      }
      if (specialKind(box) !== "custom" || path.toUpperCase() === "INBOX") {
        return fail(400, "This folder cannot be deleted");
      }
      await client.mailboxDelete(path);
      return { ok: true as const };
    },
    "Could not update the folder",
  );
}
