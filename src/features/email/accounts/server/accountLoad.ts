import type { Types } from "mongoose";
import { ownsRecord, type AccessUser } from "@/lib/access";
import { fail } from "@/lib/result";
import ImapSettings from "@/models/ImapSettings";
import SmtpSettings from "@/models/SmtpSettings";
import { failed, presentImap, presentSmtp } from "./accountPresent";

export function parseAccountId(id: string) {
  if (id.startsWith("s_") && id.length > 2) {
    return { kind: "smtp" as const, id: id.slice(2) };
  }
  if (id.startsWith("i_") && id.length > 2) {
    return { kind: "imap" as const, id: id.slice(2) };
  }
  return null;
}

export async function listEmailAccounts(user: AccessUser) {
  const filter =
    user.role === "admin" ? {} : { owner: user._id as Types.ObjectId };
  const smtpDocs = await SmtpSettings.find(filter)
    .populate("owner", "username")
    .sort({ updatedAt: -1, _id: -1 });
  const imapDocs = await ImapSettings.find(filter)
    .populate("owner", "username")
    .sort({ updatedAt: -1, _id: -1 });
  const imapBySender = new Map(
    imapDocs
      .filter((doc) => doc.sender)
      .map((doc) => [String(doc.sender), doc]),
  );
  const accounts = smtpDocs.map((doc) =>
    presentSmtp(doc, imapBySender.get(String(doc._id))),
  );
  for (const doc of imapDocs) {
    if (!doc.sender) {
      accounts.push(presentImap(doc));
    }
  }
  return accounts;
}

export async function loadEmailAccount(id: string, user: AccessUser) {
  const parsed = parseAccountId(id);
  if (!parsed) {
    return fail(404, "Account not found");
  }
  try {
    if (parsed.kind === "smtp") {
      const smtp = await SmtpSettings.findById(parsed.id).populate(
        "owner",
        "username",
      );
      if (!smtp || !ownsRecord(smtp.owner, user)) {
        return fail(404, "Account not found");
      }
      const imap = await ImapSettings.findOne({ sender: smtp._id });
      return { ok: true as const, account: presentSmtp(smtp, imap), smtp, imap };
    }
    const imap = await ImapSettings.findById(parsed.id).populate(
      "owner",
      "username",
    );
    if (!imap || !ownsRecord(imap.owner, user) || imap.sender) {
      return fail(404, "Account not found");
    }
    return { ok: true as const, account: presentImap(imap), smtp: null, imap };
  } catch (error) {
    return failed(error, "Could not load the account");
  }
}
