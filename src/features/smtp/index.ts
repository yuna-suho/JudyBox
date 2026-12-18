import type { Types } from "mongoose";
import nodemailer from "nodemailer";
import type { SmtpRow } from "@/types";
import { ownerName, ownsRecord, type AccessUser } from "@/lib/access";
import { asMongoError } from "@/lib/mongo";
import SmtpSettings from "@/models/SmtpSettings";

type Failure = { ok: false; status: number; message: string };

const HOST_LIMIT = 253;
const USERNAME_LIMIT = 320;
const PASSWORD_LIMIT = 500;
const FROM_NAME_LIMIT = 120;
const FROM_EMAIL_LIMIT = 320;
const SMTP_TIMEOUT = 10000;
const AUTH_RESPONSE_CODES = new Set([530, 534, 535, 538]);
const CONNECTION_CODES = new Set([
  "ECONNECTION",
  "ETIMEDOUT",
  "EDNS",
  "ESOCKET",
  "ETLS",
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
]);

type SmtpInput = {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
  enabled: boolean;
};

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

function present(doc: {
  _id: unknown;
  host?: string;
  port?: unknown;
  secure?: boolean;
  username?: string;
  fromName?: string;
  fromEmail?: string;
  enabled?: boolean;
  owner?: unknown;
}): SmtpRow {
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
  };
}

function parseSmtp(body: unknown, passwordRequired: boolean) {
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

export function createSmtpTransport(input: {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
}) {
  return nodemailer.createTransport({
    host: input.host,
    port: input.port,
    secure: input.secure,
    auth: {
      user: input.username,
      pass: input.password,
    },
    forceAuth: true,
    connectionTimeout: SMTP_TIMEOUT,
    greetingTimeout: SMTP_TIMEOUT,
    socketTimeout: SMTP_TIMEOUT,
    dnsTimeout: SMTP_TIMEOUT,
  });
}

export function describeSmtpError(error: unknown) {
  const code = errorCode(error);
  const reply = responseCode(error);
  if (code === "EAUTH" || AUTH_RESPONSE_CODES.has(reply)) {
    return "Username or password is invalid";
  }
  if (CONNECTION_CODES.has(code)) {
    return "Could not connect to the SMTP server";
  }
  return "";
}

async function verifySmtpLogin(input: SmtpInput) {
  const transport = createSmtpTransport(input);
  try {
    await transport.verify();
    return { ok: true as const };
  } catch (error) {
    const message = describeSmtpError(error);
    if (message) {
      return fail(400, message);
    }
    console.error(
      "SMTP login check failed",
      errorCode(error) || responseCode(error) || "unknown",
    );
    return fail(400, "Could not verify the SMTP login");
  } finally {
    transport.close();
  }
}

function failed(error: unknown, message: string) {
  const mongoError = asMongoError(error);
  if (mongoError.name === "CastError") {
    return fail(404, "SMTP server not found");
  }
  console.error(error);
  return fail(500, message);
}

export async function listSmtpServers(user: AccessUser) {
  const filter =
    user.role === "admin" ? {} : { owner: user._id as Types.ObjectId };
  const docs = await SmtpSettings.find(filter)
    .populate("owner", "username")
    .sort({ updatedAt: -1, _id: -1 });
  return docs.map((doc) => present(doc));
}

export async function createSmtpServer(body: unknown, ownerId: string) {
  const parsed = parseSmtp(body, true);
  if (!parsed.ok) {
    return parsed;
  }
  const login = await verifySmtpLogin(parsed.value);
  if (!login.ok) {
    return login;
  }
  try {
    const created = await SmtpSettings.create({
      ...parsed.value,
      owner: ownerId,
      updatedAt: new Date(),
    });
    await created.populate("owner", "username");
    return { ok: true as const, server: present(created) };
  } catch (error) {
    return failed(error, "Could not add SMTP server");
  }
}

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
      return fail(404, "SMTP server not found");
    }
    const password = parsed.value.password || existing.password;
    if (!password) {
      return fail(400, "Password is required");
    }
    const login = await verifySmtpLogin({ ...parsed.value, password });
    if (!login.ok) {
      return login;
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
    await existing.populate("owner", "username");
    return { ok: true as const, server: present(existing) };
  } catch (error) {
    return failed(error, "Could not update SMTP server");
  }
}

export async function deleteSmtpServer(id: string, user: AccessUser) {
  try {
    const existing = await SmtpSettings.findById(id);
    if (!existing || !ownsRecord(existing.owner, user)) {
      return fail(404, "SMTP server not found");
    }
    await existing.deleteOne();
    return { ok: true as const };
  } catch (error) {
    return failed(error, "Could not delete SMTP server");
  }
}
