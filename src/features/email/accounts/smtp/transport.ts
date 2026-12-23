import nodemailer from "nodemailer";
import { errorCode, fail, responseCode } from "@/lib/result";
import type { SmtpInput } from "./parse";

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

export async function verifySmtpLogin(input: SmtpInput) {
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
