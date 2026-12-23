import { ImapFlow } from "imapflow";
import { errorCode, fail } from "@/lib/result";
import type { ImapInput, ImapLogin } from "./parse";

const IMAP_TIMEOUT = 10000;
const IMAP_SOCKET_TIMEOUT = 30000;
const CONNECTION_CODES = new Set([
  "CONNECT_TIMEOUT",
  "ETIMEOUT",
  "GREETING_TIMEOUT",
  "NoConnection",
  "ECONNECTION",
  "ETIMEDOUT",
  "EDNS",
  "ESOCKET",
  "ETLS",
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ECONNRESET",
]);

function authenticationFailed(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }
  if ("authenticationFailed" in error && error.authenticationFailed === true) {
    return true;
  }
  if (
    "serverResponseCode" in error &&
    error.serverResponseCode === "AUTHENTICATIONFAILED"
  ) {
    return true;
  }
  return false;
}

export function createImapClient(input: ImapLogin, verifyOnly = false) {
  return new ImapFlow({
    host: input.host,
    port: input.port,
    secure: input.secure,
    auth: {
      user: input.username,
      pass: input.password,
    },
    logger: false,
    disableAutoIdle: true,
    verifyOnly,
    connectionTimeout: IMAP_TIMEOUT,
    greetingTimeout: IMAP_TIMEOUT,
    socketTimeout: IMAP_SOCKET_TIMEOUT,
  });
}

export function describeImapError(error: unknown) {
  if (authenticationFailed(error)) {
    return "Username or password is invalid";
  }
  if (CONNECTION_CODES.has(errorCode(error))) {
    return "Could not connect to the IMAP server";
  }
  return "";
}

export async function closeImapClient(client: ImapFlow) {
  try {
    await client.logout();
  } catch {
    client.close();
  }
}

export async function verifyImapLogin(input: ImapInput) {
  const client = createImapClient(input, true);
  try {
    await client.connect();
    return { ok: true as const };
  } catch (error) {
    const message = describeImapError(error);
    if (message) {
      return fail(400, message);
    }
    console.error("IMAP login check failed", errorCode(error) || "unknown",
    );
    return fail(400, "Could not verify the IMAP login");
  } finally {
    await closeImapClient(client);
  }
}
