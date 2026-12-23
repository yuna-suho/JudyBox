import nodemailer from "nodemailer";
import type { ImapFlow } from "imapflow";
import type { AccessUser } from "@/lib/access";
import { ownsRecord } from "@/lib/access";
import { fail } from "@/lib/result";
import {
  closeImapClient,
  createImapClient,
  describeImapError,
} from "@/features/email/accounts/imap";
import ImapSettings from "@/models/ImapSettings";
import type { StoredMessage } from "./storeTypes";

function fromAddress(name: string, email: string) {
  return name ? { name, address: email } : email;
}

export async function buildRawMessage(message: StoredMessage) {
  const transport = nodemailer.createTransport({
    streamTransport: true,
    buffer: true,
    newline: "windows",
  });
  const info = await transport.sendMail({
    from: fromAddress(message.fromName, message.fromEmail),
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
    attachments: message.attachments.map((file) => ({
      filename: file.filename,
      content: file.content,
      contentType: file.contentType,
      cid: file.cid || undefined,
      contentDisposition: file.inline ? ("inline" as const) : ("attachment" as const),
    })),
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  return Buffer.isBuffer(info.message)
    ? info.message
    : Buffer.from(String(info.message || ""));
}

export async function specialMailbox(
  client: ImapFlow,
  kind: "sent" | "drafts",
) {
  const boxes = await client.list();
  const special = kind === "sent" ? "\\sent" : "\\drafts";
  const named = kind === "sent" ? /sent/i : /draft/i;
  const match =
    boxes.find((box) => (box.specialUse || "").toLowerCase() === special) ||
    boxes.find((box) => named.test(box.path) || named.test(box.name || ""));
  return match?.path || "";
}

export async function appendImapMessage(
  imapId: string,
  user: AccessUser,
  kind: "sent" | "drafts",
  message: StoredMessage,
  replaceId?: string,
) {
  const server = await ImapSettings.findById(imapId);
  if (!server || !ownsRecord(server.owner, user) || !server.enabled) {
    return fail(400, "IMAP is not available for this account");
  }
  const client = createImapClient(server);
  try {
    await client.connect();
    const mailbox = await specialMailbox(client, kind);
    if (!mailbox) {
      return fail(400, `Could not find the ${kind === "sent" ? "Sent" : "Drafts"} folder`);
    }
    const raw = await buildRawMessage(message);
    const flags = kind === "sent" ? ["\\Seen"] : ["\\Draft", "\\Seen"];
    const appended = await client.append(mailbox, raw, flags, new Date());
    if (replaceId) {
      const lock = await client.getMailboxLock(mailbox);
      try {
        await client.messageDelete(replaceId, { uid: true });
      } catch (error) {
        console.error("Could not replace the previous draft", error);
      } finally {
        lock.release();
      }
    }
    return {
      ok: true as const,
      id: appended && typeof appended === "object" && "uid" in appended
        ? String(appended.uid || "")
        : "",
    };
  } catch (error) {
    const known = describeImapError(error);
    if (known) {
      return fail(400, known);
    }
    console.error("IMAP append failed", error);
    return fail(400, "Could not store the message with IMAP");
  } finally {
    await closeImapClient(client);
  }
}
