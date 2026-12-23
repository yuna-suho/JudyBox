import type { EmailAccount } from "@/types";
import { ownerName } from "@/lib/access";
import { asMongoError } from "@/lib/mongo";
import { fail } from "@/lib/result";

function serverText(host: string, port: number) {
  return `${host}:${port}`;
}

export function presentSmtp(
  doc: {
    _id: unknown;
    host?: string;
    port?: number;
    secure?: boolean;
    username?: string;
    fromName?: string;
    fromEmail?: string;
    enabled?: boolean;
    owner?: unknown;
  },
  imap?: {
    _id: unknown;
    host?: string;
    port?: number;
    secure?: boolean;
    enabled?: boolean;
  } | null,
): EmailAccount {
  return {
    id: `s_${String(doc._id)}`,
    smtpId: String(doc._id),
    imapId: imap ? String(imap._id) : null,
    smtpServer: serverText(doc.host || "", doc.port || 587),
    imapServer: imap ? serverText(imap.host || "", imap.port || 993) : "",
    smtpSecure: doc.secure === true,
    imapSecure: imap ? imap.secure === true : true,
    username: doc.username || "",
    fromName: doc.fromName || "",
    fromEmail: doc.fromEmail || "",
    smtpEnabled: doc.enabled === true,
    imapEnabled: imap?.enabled === true,
    hasSmtp: true,
    hasImap: Boolean(imap),
    ownerName: ownerName(doc.owner),
  };
}

export function presentImap(doc: {
  _id: unknown;
  host?: string;
  port?: number;
  secure?: boolean;
  username?: string;
  enabled?: boolean;
  owner?: unknown;
}): EmailAccount {
  return {
    id: `i_${String(doc._id)}`,
    smtpId: null,
    imapId: String(doc._id),
    smtpServer: "",
    imapServer: serverText(doc.host || "", doc.port || 993),
    smtpSecure: false,
    imapSecure: doc.secure === true,
    username: doc.username || "",
    fromName: "",
    fromEmail: "",
    smtpEnabled: false,
    imapEnabled: doc.enabled === true,
    hasSmtp: false,
    hasImap: true,
    ownerName: ownerName(doc.owner),
  };
}

export function failed(error: unknown, message: string) {
  const mongoError = asMongoError(error);
  if (mongoError.name === "CastError") {
    return fail(404, "Account not found");
  }
  console.error(error);
  return fail(500, message);
}

export function smtpBody(input: Record<string, unknown>) {
  return {
    host: input.host,
    port: input.port,
    secure: input.secure,
    username: input.username,
    password: input.password,
    fromName: input.fromName,
    fromEmail: input.fromEmail,
    enabled: input.enabled,
    imap: input.useImap
      ? {
          host: input.imapHost,
          port: input.imapPort,
          secure: input.imapSecure,
          enabled: true,
        }
      : null,
  };
}
