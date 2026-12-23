import type { Types } from "mongoose";
import { ownsRecord, type AccessUser } from "@/lib/access";
import { fail } from "@/lib/result";
import { verifyImapLogin } from "@/features/email/accounts/imap";
import ImapSettings from "@/models/ImapSettings";
import SmtpSettings from "@/models/SmtpSettings";
import { failed, imapBySenderIds, parseSmtp, present, readOptionalImap } from "./parse";
import { verifySmtpLogin } from "./transport";

export async function listSmtpServers(user: AccessUser) {
  const filter =
    user.role === "admin" ? {} : { owner: user._id as Types.ObjectId };
  const docs = await SmtpSettings.find(filter)
    .populate("owner", "username")
    .sort({ updatedAt: -1, _id: -1 });
  const imapDocs = await imapBySenderIds(docs.map((doc) => doc._id));
  return docs.map((doc) => present(doc, imapDocs.get(String(doc._id))));
}

export async function createSmtpServer(body: unknown, ownerId: string) {
  const parsed = parseSmtp(body, true);
  if (!parsed.ok) {
    return parsed;
  }
  const imap = readOptionalImap(
    body,
    parsed.value.username,
    parsed.value.password,
  );
  if (!imap.ok) {
    return imap;
  }
  const login = await verifySmtpLogin(parsed.value);
  if (!login.ok) {
    return login;
  }
  if (imap.value) {
    const imapLogin = await verifyImapLogin(imap.value);
    if (!imapLogin.ok) {
      return imapLogin;
    }
  }
  try {
    const created = await SmtpSettings.create({
      ...parsed.value,
      owner: ownerId,
      updatedAt: new Date(),
    });
    let createdImap = null;
    if (imap.value) {
      try {
        createdImap = await ImapSettings.create({
          ...imap.value,
          owner: ownerId,
          sender: created._id,
          updatedAt: new Date(),
        });
      } catch (error) {
        await created.deleteOne();
        return failed(error, "Could not add sender");
      }
    }
    await created.populate("owner", "username");
    return { ok: true as const, server: present(created, createdImap) };
  } catch (error) {
    return failed(error, "Could not add sender");
  }
}

export async function deleteSmtpServer(id: string, user: AccessUser) {
  try {
    const existing = await SmtpSettings.findById(id);
    if (!existing || !ownsRecord(existing.owner, user)) {
      return fail(404, "Sender not found");
    }
    await ImapSettings.deleteMany({ sender: existing._id });
    await existing.deleteOne();
    return { ok: true as const };
  } catch (error) {
    return failed(error, "Could not delete sender");
  }
}
