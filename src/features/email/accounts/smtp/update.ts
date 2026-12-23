import { ownsRecord, type AccessUser } from "@/lib/access";
import { fail } from "@/lib/result";
import { verifyImapLogin } from "@/features/email/accounts/imap";
import ImapSettings from "@/models/ImapSettings";
import SmtpSettings from "@/models/SmtpSettings";
import { failed, parseSmtp, present, readOptionalImap } from "./parse";
import { verifySmtpLogin } from "./transport";


export async function updateSmtpServer(
  id: string,
  body: unknown,
  user: AccessUser,
) {
  const parsed = parseSmtp(body, false);
  if (!parsed.ok) {
    return parsed;
  }
  try {
    const existing = await SmtpSettings.findById(id);
    if (!existing || !ownsRecord(existing.owner, user)) {
      return fail(404, "Sender not found");
    }
    const existingImap = await ImapSettings.findOne({ sender: existing._id });
    const password = parsed.value.password || existing.password;
    if (!password) {
      return fail(400, "Password is required");
    }
    const imap = readOptionalImap(body, parsed.value.username, password);
    if (!imap.ok) {
      return imap;
    }
    const login = await verifySmtpLogin({ ...parsed.value, password });
    if (!login.ok) {
      return login;
    }
    if (imap.provided && imap.value) {
      const imapLogin = await verifyImapLogin(imap.value);
      if (!imapLogin.ok) {
        return imapLogin;
      }
    }
    existing.host = parsed.value.host;
    existing.port = parsed.value.port;
    existing.secure = parsed.value.secure;
    existing.username = parsed.value.username;
    existing.fromName = parsed.value.fromName;
    existing.fromEmail = parsed.value.fromEmail;
    existing.enabled = parsed.value.enabled;
    existing.updatedAt = new Date();
    if (parsed.value.password) {
      existing.password = parsed.value.password;
    }
    await existing.save();
    let savedImap = existingImap;
    if (imap.provided && !imap.value) {
      if (existingImap) {
        await existingImap.deleteOne();
      }
      savedImap = null;
    } else if (imap.provided && imap.value) {
      if (existingImap) {
        existingImap.host = imap.value.host;
        existingImap.port = imap.value.port;
        existingImap.secure = imap.value.secure;
        existingImap.username = imap.value.username;
        existingImap.password = imap.value.password;
        existingImap.enabled = imap.value.enabled;
        existingImap.updatedAt = new Date();
        await existingImap.save();
        savedImap = existingImap;
      } else {
        savedImap = await ImapSettings.create({
          ...imap.value,
          owner: existing.owner,
          sender: existing._id,
          updatedAt: new Date(),
        });
      }
    }
    await existing.populate("owner", "username");
    return { ok: true as const, server: present(existing, savedImap) };
  } catch (error) {
    return failed(error, "Could not update sender");
  }
}
