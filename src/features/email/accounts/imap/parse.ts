import type { ImapRow } from "@/types";
import { ownerName } from "@/lib/access";
import { asMongoError } from "@/lib/mongo";
import { asRecord, fail, readText } from "@/lib/result";

const HOST_LIMIT = 253;
const USERNAME_LIMIT = 320;
const PASSWORD_LIMIT = 500;

export type ImapLogin = {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
};

export type ImapInput = ImapLogin & {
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
  enabled?: boolean;
  owner?: unknown;
}): ImapRow {
  return {
    _id: String(doc._id),
    host: doc.host || "",
    port: readPort(doc.port) ?? 993,
    secure: doc.secure === true,
    username: doc.username || "",
    enabled: doc.enabled === true,
    ownerName: ownerName(doc.owner),
  };
}

export function parseImap(
  body: unknown,
  passwordRequired: boolean,
  fieldPrefix = "",
) {
  const input = asRecord(body);
  const host = readText(input.host).toLowerCase();
  const port = readPort(input.port);
  const secure = input.secure === true;
  const username = readText(input.username);
  const password = typeof input.password === "string" ? input.password : "";
  const enabled = input.enabled === true;
  const label = fieldPrefix ? `${fieldPrefix} ` : "";

  if (!host) {
    return fail(400, `${label}Host is required`);
  }
  if (!isHost(host)) {
    return fail(400, `${label}Host is invalid`);
  }
  if (port === null) {
    return fail(400, `${label}Port must be between 1 and 65535`);
  }
  if (!username) {
    return fail(400, `${label}Username is required`);
  }
  if (username.length > USERNAME_LIMIT) {
    return fail(400, `${label}Username is too long`);
  }
  if (passwordRequired && !password) {
    return fail(400, `${label}Password is required`);
  }
  if (password.length > PASSWORD_LIMIT) {
    return fail(400, `${label}Password is too long`);
  }

  const value: ImapInput = {
    host,
    port,
    secure,
    username,
    password,
    enabled,
  };
  return { ok: true as const, value };
}

export function failed(error: unknown, message: string) {
  const mongoError = asMongoError(error);
  if (mongoError.name === "CastError") {
    return fail(404, "IMAP server not found");
  }
  console.error(error);
  return fail(500, message);
}
