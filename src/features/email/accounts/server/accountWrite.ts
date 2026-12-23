import { ownsRecord, type AccessUser } from "@/lib/access";
import { asRecord, fail } from "@/lib/result";
import { parseImap, verifyImapLogin } from "@/features/email/accounts/imap";
import {
  createSmtpServer,
  deleteSmtpServer,
  updateSmtpServer,
} from "@/features/email/accounts/smtp";
import ImapSettings from "@/models/ImapSettings";
import { loadEmailAccount, parseAccountId } from "./accountLoad";
import { failed, presentImap, smtpBody } from "./accountPresent";

export async function createEmailAccount(body: unknown, ownerId: string) {
  const input = asRecord(body);
  const useSmtp = input.useSmtp !== false;
  const useImap = input.useImap === true;
  if (!useSmtp && !useImap) {
    return fail(400, "Add SMTP, IMAP, or both");
  }
  if (useSmtp) {
    const created = await createSmtpServer(
      { ...smtpBody(input), enabled: true },
      ownerId,
    );
    if (!created.ok) {
      return created;
    }
    const loaded = await loadEmailAccount(`s_${created.server._id}`, {
      _id: ownerId,
      role: "admin",
    });
    if (!loaded.ok) {
      return loaded;
    }
    return { ok: true as const, account: loaded.account };
  }
  const parsed = parseImap(
    {
      host: input.imapHost,
      port: input.imapPort,
      secure: input.imapSecure,
      username: input.username,
      password: input.password,
      enabled: true,
    },
    true,
    "IMAP",
  );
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
    return { ok: true as const, account: presentImap(created) };
  } catch (error) {
    return failed(error, "Could not add the account");
  }
}

export async function updateEmailAccount(
  id: string,
  body: unknown,
  user: AccessUser,
) {
  const loaded = await loadEmailAccount(id, user);
  if (!loaded.ok) {
    return loaded;
  }
  const input = asRecord(body);
  const useSmtp = input.useSmtp !== false;
  const useImap = input.useImap === true;
  if (!useSmtp && !useImap) {
    return fail(400, "Add SMTP, IMAP, or both");
  }

  if (loaded.smtp) {
    if (!useSmtp) {
      return fail(400, "SMTP cannot be removed from this account");
    }
    const body = smtpBody(input);
    const updated = await updateSmtpServer(
      String(loaded.smtp._id),
      {
        ...body,
        enabled: loaded.smtp.enabled === true,
        imap: body.imap
          ? {
              ...body.imap,
              enabled: loaded.imap ? loaded.imap.enabled === true : true,
            }
          : body.imap,
      },
      user,
    );
    if (!updated.ok) {
      return updated;
    }
    const next = await loadEmailAccount(id, user);
    if (!next.ok) {
      return next;
    }
    return { ok: true as const, account: next.account };
  }

  if (useSmtp) {
    return fail(400, "Add SMTP as a new account");
  }
  if (!loaded.imap) {
    return fail(404, "Account not found");
  }
  const password =
    typeof input.password === "string" && input.password
      ? input.password
      : loaded.imap.password;
  const parsed = parseImap(
    {
      host: input.imapHost,
      port: input.imapPort,
      secure: input.imapSecure,
      username: input.username,
      password,
      enabled: loaded.imap.enabled === true,
    },
    true,
    "IMAP",
  );
  if (!parsed.ok) {
    return parsed;
  }
  const login = await verifyImapLogin(parsed.value);
  if (!login.ok) {
    return login;
  }
  try {
    loaded.imap.host = parsed.value.host;
    loaded.imap.port = parsed.value.port;
    loaded.imap.secure = parsed.value.secure;
    loaded.imap.username = parsed.value.username;
    loaded.imap.password = parsed.value.password;
    loaded.imap.enabled = parsed.value.enabled;
    loaded.imap.updatedAt = new Date();
    await loaded.imap.save();
    await loaded.imap.populate("owner", "username");
    return { ok: true as const, account: presentImap(loaded.imap) };
  } catch (error) {
    return failed(error, "Could not update the account");
  }
}

export async function setEmailAccountEnabled(
  id: string,
  body: unknown,
  user: AccessUser,
) {
  const input = asRecord(body);
  if (typeof input.enabled !== "boolean") {
    return fail(400, "Enabled is required");
  }
  const loaded = await loadEmailAccount(id, user);
  if (!loaded.ok) {
    return loaded;
  }
  try {
    const enabled = input.enabled;
    const updatedAt = new Date();
    if (loaded.smtp) {
      loaded.smtp.enabled = enabled;
      loaded.smtp.updatedAt = updatedAt;
      await loaded.smtp.save();
    }
    if (loaded.imap) {
      loaded.imap.enabled = enabled;
      loaded.imap.updatedAt = updatedAt;
      await loaded.imap.save();
    }
    const next = await loadEmailAccount(id, user);
    if (!next.ok) {
      return next;
    }
    return { ok: true as const, account: next.account };
  } catch (error) {
    return failed(error, "Could not update the account");
  }
}

export async function deleteEmailAccount(id: string, user: AccessUser) {
  const parsed = parseAccountId(id);
  if (!parsed) {
    return fail(404, "Account not found");
  }
  if (parsed.kind === "smtp") {
    return deleteSmtpServer(parsed.id, user);
  }
  try {
    const imap = await ImapSettings.findById(parsed.id);
    if (!imap || !ownsRecord(imap.owner, user) || imap.sender) {
      return fail(404, "Account not found");
    }
    await imap.deleteOne();
    return { ok: true as const };
  } catch (error) {
    return failed(error, "Could not delete the account");
  }
}
