import type { Types } from "mongoose";
import { ownsRecord, type AccessUser } from "@/lib/access";
import { fail } from "@/lib/result";
import ImapSettings from "@/models/ImapSettings";
import { failed, parseImap, present } from "./parse";
import { verifyImapLogin } from "./client";

export async function listImapServers(user: AccessUser) {
  const filter =
    user.role === "admin" ? {} : { owner: user._id as Types.ObjectId };
  const docs = await ImapSettings.find(filter)
    .populate("owner", "username")
    .sort({ updatedAt: -1, _id: -1 });
  return docs.map((doc) => present(doc));
}

export async function loadOwnedImap(id: string, user: AccessUser) {
  try {
    const server = await ImapSettings.findById(id);
    if (!server || !ownsRecord(server.owner, user)) {
      return fail(404, "IMAP server not found");
    }
    if (!server.enabled) {
      return fail(400, "Choose an enabled IMAP server");
    }
    return { ok: true as const, server };
  } catch (error) {
    return failed(error, "Could not load the IMAP server");
  }
}

export async function createImapServer(body: unknown, ownerId: string) {
  const parsed = parseImap(body, true);
  if (!parsed.ok) {
    return parsed;
  }
  const login = await verifyImapLogin(parsed.value);
  if (!login.ok) {
    return login;
  }
  try {
    const created = await ImapSettings.create({
      ...parsed.value,
      owner: ownerId,
      updatedAt: new Date(),
    });
    await created.populate("owner", "username");
    return { ok: true as const, server: present(created) };
  } catch (error) {
    return failed(error, "Could not add IMAP server");
  }
}

export async function updateImapServer(
  id: string,
  body: unknown,
  user: AccessUser,
) {
  const parsed = parseImap(body, false);
  if (!parsed.ok) {
    return parsed;
  }
  try {
    const existing = await ImapSettings.findById(id);
    if (!existing || !ownsRecord(existing.owner, user)) {
      return fail(404, "IMAP server not found");
    }
    const password = parsed.value.password || existing.password;
    if (!password) {
      return fail(400, "Password is required");
    }
    const login = await verifyImapLogin({ ...parsed.value, password });
    if (!login.ok) {
      return login;
    }
    existing.host = parsed.value.host;
    existing.port = parsed.value.port;
    existing.secure = parsed.value.secure;
    existing.username = parsed.value.username;
    existing.enabled = parsed.value.enabled;
    existing.updatedAt = new Date();
    if (parsed.value.password) {
      existing.password = parsed.value.password;
    }
    await existing.save();
    await existing.populate("owner", "username");
    return { ok: true as const, server: present(existing) };
  } catch (error) {
    return failed(error, "Could not update IMAP server");
  }
}

export async function deleteImapServer(id: string, user: AccessUser) {
  try {
    const existing = await ImapSettings.findById(id);
    if (!existing || !ownsRecord(existing.owner, user)) {
      return fail(404, "IMAP server not found");
    }
    await existing.deleteOne();
    return { ok: true as const };
  } catch (error) {
    return failed(error, "Could not delete IMAP server");
  }
}
