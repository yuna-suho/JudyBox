import { parseHostPort } from "@/utils/hostPort";
import type { EmailAccount } from "@/types";

export type AccountFormValues = {
  useSmtp: boolean;
  useImap: boolean;
  server: string;
  secure: boolean;
  imapServer: string;
  imapSecure: boolean;
  username: string;
  password?: string;
  fromName?: string;
  fromEmail: string;
};

const createDefaults: AccountFormValues = {
  useSmtp: true,
  useImap: false,
  server: "",
  secure: false,
  imapServer: "",
  imapSecure: true,
  username: "",
  password: "",
  fromName: "",
  fromEmail: "",
};

export function serverRule(example: string, requiredMessage: string) {
  return {
    validator: (_: unknown, value: string) => {
      const text = typeof value === "string" ? value.trim() : "";
      if (!text) {
        return Promise.reject(new Error(requiredMessage));
      }
      if (!parseHostPort(text)) {
        return Promise.reject(
          new Error(`Use host:port, for example ${example}`),
        );
      }
      return Promise.resolve();
    },
  };
}

export function formValues(account: EmailAccount | null): AccountFormValues {
  if (!account) {
    return createDefaults;
  }
  return {
    useSmtp: account.hasSmtp,
    useImap: account.hasImap,
    server: account.smtpServer,
    secure: account.smtpSecure,
    imapServer: account.imapServer,
    imapSecure: account.imapSecure,
    username: account.username,
    password: "",
    fromName: account.fromName,
    fromEmail: account.fromEmail,
  };
}

export function accountBody(values: AccountFormValues) {
  const smtp = values.useSmtp ? parseHostPort(values.server) : null;
  const imap = values.useImap ? parseHostPort(values.imapServer) : null;
  if ((values.useSmtp && !smtp) || (values.useImap && !imap)) {
    return null;
  }
  return {
    useSmtp: values.useSmtp === true,
    useImap: values.useImap === true,
    host: smtp?.host || "",
    port: smtp?.port || 587,
    secure: values.secure === true,
    imapHost: imap?.host || "",
    imapPort: imap?.port || 993,
    imapSecure: values.imapSecure === true,
    username: values.username.trim(),
    password: values.password || "",
    fromName: values.fromName?.trim() || "",
    fromEmail: values.fromEmail?.trim() || "",
  };
}
