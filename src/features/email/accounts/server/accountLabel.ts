import type { EmailAccount } from "@/types";

export function accountLabel(account: EmailAccount) {
  if (account.hasSmtp) {
    const from = account.fromName
      ? `${account.fromName} <${account.fromEmail}>`
      : account.fromEmail;
    return from || account.smtpServer;
  }
  return `${account.username} (${account.imapServer})`;
}
