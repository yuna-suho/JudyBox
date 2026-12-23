import { ownsRecord, type AccessUser } from "@/lib/access";
import { asMongoError } from "@/lib/mongo";
import { asRecord, fail, readText } from "@/lib/result";
import SmtpSettings from "@/models/SmtpSettings";
import {
  countTrackerImages,
  emailHtmlIsEmpty,
  emailHtmlText,
  sanitizeEmailHtml,
} from "@/features/email/mail/compose/html";
import {
  appendImapMessage,
  storeOutgoingMessage,
} from "@/features/email/mail/store";
import { loadEmailAccount } from "@/features/email/accounts/server";
import { htmlTooLong, readAttachments, withInlineImages } from "./attachments";

export async function saveDraft(
  body: unknown,
  user: AccessUser,
  files: File[] = [],
) {
  const input = asRecord(body);
  const smtpId = readText(input.smtpId);
  const accountId = readText(input.accountId);
  const draftId = readText(input.draftId);
  const to = typeof input.to === "string" ? input.to.trim() : "";
  const subject = readText(input.subject);
  const htmlInput = typeof input.html === "string" ? input.html : "";
  const html = sanitizeEmailHtml(htmlInput);
  const text = emailHtmlText(html);
  if (!smtpId && !accountId) {
    return fail(400, "Choose a sender");
  }
  if (!to && !subject && emailHtmlIsEmpty(html) && files.length === 0) {
    return fail(400, "Draft is empty");
  }
  if (htmlTooLong(htmlInput, html)) {
    return fail(400, "Message is too long");
  }
  if (countTrackerImages(html) > 1) {
    return fail(400, "Only one tracker image can be inserted in an email");
  }
  const attached = await readAttachments(files);
  if (!attached.ok) {
    return attached;
  }
  const prepared = withInlineImages(html, attached.attachments);
  if (!prepared.ok) {
    return prepared;
  }
  try {
    if (!smtpId) {
      const loaded = await loadEmailAccount(accountId, user);
      if (!loaded.ok) {
        return loaded;
      }
      if (!loaded.imap?.enabled) {
        return fail(400, "Enable IMAP to save this draft");
      }
      const stored = await appendImapMessage(
        String(loaded.imap._id),
        user,
        "drafts",
        {
          fromName: "",
          fromEmail: loaded.imap.username || "",
          to,
          subject,
          html: prepared.html,
          text,
          attachments: prepared.attachments,
        },
        draftId,
      );
      if (!stored.ok) {
        return stored;
      }
      return { ok: true as const, id: stored.id };
    }
    const server = await SmtpSettings.findById(smtpId);
    if (!server || !ownsRecord(server.owner, user)) {
      return fail(404, "Sender not found");
    }
    const stored = await storeOutgoingMessage(
      smtpId,
      user,
      "drafts",
      {
        fromName: server.fromName,
        fromEmail: server.fromEmail,
        to,
        subject,
        html: prepared.html,
        text,
        attachments: prepared.attachments,
      },
      draftId,
    );
    if (!stored.ok) {
      return stored;
    }
    return { ok: true as const, id: stored.id };
  } catch (error) {
    const mongoError = asMongoError(error);
    if (mongoError.name === "CastError") {
      return fail(404, "Sender not found");
    }
    console.error(error);
    return fail(500, "Could not save the draft");
  }
}
