import { ownsRecord, type AccessUser } from "@/lib/access";
import { asMongoError } from "@/lib/mongo";
import SmtpSettings from "@/models/SmtpSettings";
import {
  emailHtmlIsEmpty,
  emailHtmlText,
  sanitizeEmailHtml,
} from "@/features/email/html";
import {
  createSmtpTransport,
  describeSmtpError,
} from "@/features/smtp";

type Failure = { ok: false; status: number; message: string };

const SUBJECT_LIMIT = 200;
const BODY_LIMIT = 50000;
const RECIPIENT_LIMIT = 20;

function fail(status: number, message: string): Failure {
  return { ok: false, status, message };
}

function asRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

function readText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function isEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function readRecipients(value: unknown) {
  if (typeof value !== "string") {
    return [];
  }
  const seen = new Set<string>();
  const recipients: string[] = [];
  for (const part of value.split(/[,;\n]/)) {
    const email = part.trim().toLowerCase();
    if (!email || seen.has(email)) {
      continue;
    }
    seen.add(email);
    recipients.push(email);
  }
  return recipients;
}

function errorCode(error: unknown) {
  if (!error || typeof error !== "object" || !("code" in error)) {
    return "";
  }
  return typeof error.code === "string" ? error.code : "";
}

function responseCode(error: unknown) {
  if (!error || typeof error !== "object" || !("responseCode" in error)) {
    return 0;
  }
  return typeof error.responseCode === "number" ? error.responseCode : 0;
}

function fromAddress(name: string, email: string) {
  return name ? { name, address: email } : email;
}

export async function sendEmail(body: unknown, user: AccessUser) {
  const input = asRecord(body);
  const smtpId = readText(input.smtpId);
  const recipients = readRecipients(input.to);
  const subject = readText(input.subject);
  const htmlInput = typeof input.html === "string" ? input.html : "";
  const html = sanitizeEmailHtml(htmlInput);
  const text = emailHtmlText(html);

  if (!smtpId) {
    return fail(400, "Choose an SMTP server");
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
  if (htmlInput.length > BODY_LIMIT || html.length > BODY_LIMIT) {
    return fail(400, "Message is too long");
  }
  if (emailHtmlIsEmpty(html)) {
    return fail(400, "Message is required");
  }

  try {
    const server = await SmtpSettings.findById(smtpId);
    if (!server || !ownsRecord(server.owner, user)) {
      return fail(404, "SMTP server not found");
    }
    if (!server.enabled) {
      return fail(400, "Choose an enabled SMTP server");
    }

    const transport = createSmtpTransport(server);
    try {
      await transport.sendMail({
        from: fromAddress(server.fromName, server.fromEmail),
        to: recipients,
        subject,
        html,
        text,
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

    return { ok: true as const };
  } catch (error) {
    const mongoError = asMongoError(error);
    if (mongoError.name === "CastError") {
      return fail(404, "SMTP server not found");
    }
    console.error(error);
    return fail(500, "Could not send the email");
  }
}
