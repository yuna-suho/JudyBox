import type { Types } from "mongoose";
import type { SmtpImap, SmtpRow } from "@/types";
import { ownerName } from "@/lib/access";
import { asMongoError } from "@/lib/mongo";
import { asRecord, fail, isEmail, readText } from "@/lib/result";
import { parseImap } from "@/features/email/accounts/imap";
import ImapSettings from "@/models/ImapSettings";

const HOST_LIMIT = 253;
const USERNAME_LIMIT = 320;
const PASSWORD_LIMIT = 500;
const FROM_NAME_LIMIT = 120;
const FROM_EMAIL_LIMIT = 320;

export type SmtpInput = {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
  enabled: boolean;
};

function isHost(host: string) {
  return (
    host.length > 0 &&
    host.length <= HOST_LIMIT &&
    !/\s/.test(host) &&
    !host.includes("://") &&
    !host.includes("/")
  );
}

function readPort(value: unknown) {
  const port =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim()
        ? Number(value)
        : Number.NaN;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return null;
  }
  return port;
}

export function present(doc: {
  _id: unknown;
  host?: string;
  port?: unknown;
  secure?: boolean;
  username?: string;
  fromName?: string;
  fromEmail?: string;
  enabled?: boolean;
  owner?: unknown;
}, imap?: unknown): SmtpRow {
  return {
    _id: String(doc._id),
    host: doc.host || "",
    port: readPort(doc.port) ?? 587,
    secure: doc.secure === true,
    username: doc.username || "",
    fromName: doc.fromName || "",
    fromEmail: doc.fromEmail || "",
    enabled: doc.enabled === true,
    ownerName: ownerName(doc.owner),
    imap: presentImap(imap),
  };
}

function presentImap(doc: unknown): SmtpImap | null {
  if (!doc || typeof doc !== "object") {
    return null;
  }
  const row = doc as {
    _id?: unknown;
    host?: string;
    port?: unknown;
    secure?: boolean;
    username?: string;
    enabled?: boolean;
  };
  if (!row._id) {
    return null;
  }
  return {
    _id: String(row._id),
    host: row.host || "",
    port: readPort(row.port) ?? 993,
    secure: row.secure === true,
    username: row.username || "",
    enabled: row.enabled === true,
  };
}

export function readOptionalImap(
  body: unknown,
  username: string,
  password: string,
) {
  const input = asRecord(body);
  if (!("imap" in input) || input.imap == null || input.imap === false) {
    return { ok: true as const, value: null, provided: "imap" in input };
  }
  const parsed = parseImap(
    {
      ...asRecord(input.imap),
      username,
      password,
    },
    true,
    "IMAP",
  );
  if (!parsed.ok) {
    return parsed;
  }
  return { ok: true as const, value: parsed.value, provided: true };
}

export async function imapBySenderIds(ids: Types.ObjectId[]) {
  if (ids.length === 0) {
    return new Map<string, unknown>();
  }
  const docs = await ImapSettings.find({ sender: { $in: ids } });
  return new Map(docs.map((doc) => [String(doc.sender), doc]));
}

export function parseSmtp(body: unknown, passwordRequired: boolean) {
  const input = asRecord(body);
  const host = readText(input.host).toLowerCase();
  const port = readPort(input.port);
  const secure = input.secure === true;
  const username = readText(input.username);
  const password = typeof input.password === "string" ? input.password : "";
  const fromName = readText(input.fromName);
  const fromEmail = readText(input.fromEmail).toLowerCase();
  const enabled = input.enabled === true;

  if (!host) {
    return fail(400, "Host is required");
  }
  if (!isHost(host)) {
    return fail(400, "Host is invalid");
  }
  if (port === null) {
    return fail(400, "Port must be between 1 and 65535");
  }
  if (!username) {
    return fail(400, "Username is required");
  }
  if (username.length > USERNAME_LIMIT) {
    return fail(400, "Username is too long");
  }
  if (passwordRequired && !password) {
    return fail(400, "Password is required");
  }
  if (password.length > PASSWORD_LIMIT) {
    return fail(400, "Password is too long");
  }
  if (fromName.length > FROM_NAME_LIMIT) {
    return fail(400, "From name is too long");
  }
  if (!fromEmail) {
    return fail(400, "From email is required");
  }
  if (fromEmail.length > FROM_EMAIL_LIMIT || !isEmail(fromEmail)) {
    return fail(400, "From email is invalid");
  }

  const value: SmtpInput = {
    host,
    port,
    secure,
    username,
    password,
    fromName,
    fromEmail,
    enabled,
  };
  return { ok: true as const, value };
}

export function failed(error: unknown, message: string) {
  const mongoError = asMongoError(error);
  if (mongoError.name === "CastError") {
    return fail(404, "Sender not found");
  }
  console.error(error);
  return fail(500, message);
}
