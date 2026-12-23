import { ownsRecord, type AccessUser } from "@/lib/access";
import { asMongoError } from "@/lib/mongo";
import {
  asRecord,
  errorCode,
  fail,
  isEmail,
  readText,
  responseCode,
} from "@/lib/result";
import SmtpSettings from "@/models/SmtpSettings";
import {
  countTrackerImages,
  emailHtmlIsEmpty,
  emailHtmlText,
  sanitizeEmailHtml,
} from "@/features/email/mail/compose/html";
import {
  createSmtpTransport,
  describeSmtpError,
} from "@/features/email/accounts/smtp";
import {
  deleteStoredDraft,
  storeOutgoingMessage,
} from "@/features/email/mail/store";
import {
  RECIPIENT_LIMIT,
  SUBJECT_LIMIT,
  fromAddress,
  htmlTooLong,
  mailAttachments,
  readAttachments,
  readRecipients,
  withInlineImages,
} from "./attachments";

export async function sendEmail(
  body: unknown,
  user: AccessUser,
  files: File[] = [],
) {
  const input = asRecord(body);
  const smtpId = readText(input.smtpId);
  const draftId = readText(input.draftId);
  const recipients = readRecipients(input.to);
  const subject = readText(input.subject);
  const htmlInput = typeof input.html === "string" ? input.html : "";
  const html = sanitizeEmailHtml(htmlInput);
  const text = emailHtmlText(html);

  if (!smtpId) {
    return fail(400, "Choose a sender");
  }
  if (recipients.length === 0) {
    return fail(400, "Recipient is required");
  }
  if (recipients.length > RECIPIENT_LIMIT) {
    return fail(400, "Too many recipients");
  }
  if (recipients.some((email) => !isEmail(email))) {
    return fail(400, "Recipient email is invalid");
  }
  if (!subject) {
    return fail(400, "Subject is required");
  }
  if (subject.length > SUBJECT_LIMIT) {
    return fail(400, "Subject is too long");
  }
  if (htmlTooLong(htmlInput, html)) {
    return fail(400, "Message is too long");
  }
  if (emailHtmlIsEmpty(html)) {
    return fail(400, "Message is required");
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
    const server = await SmtpSettings.findById(smtpId);
    if (!server || !ownsRecord(server.owner, user)) {
      return fail(404, "Sender not found");
    }
    if (!server.enabled) {
      return fail(400, "Choose an enabled sender");
    }

    const transport = createSmtpTransport(server);
    try {
      await transport.sendMail({
        from: fromAddress(server.fromName, server.fromEmail),
        to: recipients,
        subject,
        html: prepared.html,
        text,
        attachments: mailAttachments(prepared.attachments),
        disableFileAccess: true,
        disableUrlAccess: true,
      });
    } catch (error) {
      const known = describeSmtpError(error);
      if (known) {
        return fail(400, known);
      }
      const reply = responseCode(error);
      if (errorCode(error) === "EENVELOPE" || (reply >= 450 && reply <= 599)) {
        return fail(400, "The mail server rejected the message");
      }
      console.error(
        "Email send failed",
        errorCode(error) || reply || "unknown",
      );
      return fail(400, "Could not send the email");
    } finally {
      transport.close();
    }

    try {
      await storeOutgoingMessage(smtpId, user, "sent", {
        fromName: server.fromName,
        fromEmail: server.fromEmail,
        to: recipients.join(", "),
        subject,
        html: prepared.html,
        text,
        attachments: prepared.attachments,
      });
      await deleteStoredDraft(smtpId, user, draftId);
    } catch (error) {
      console.error("Could not store the sent message", error);
    }

    return { ok: true as const };
  } catch (error) {
    const mongoError = asMongoError(error);
    if (mongoError.name === "CastError") {
      return fail(404, "Sender not found");
    }
    console.error(error);
    return fail(500, "Could not send the email");
  }
}
