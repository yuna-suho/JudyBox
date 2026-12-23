export type SmtpImap = {
  _id: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  enabled: boolean;
};

export type EmailAccount = {
  id: string;
  smtpId: string | null;
  imapId: string | null;
  smtpServer: string;
  imapServer: string;
  smtpSecure: boolean;
  imapSecure: boolean;
  username: string;
  fromName: string;
  fromEmail: string;
  smtpEnabled: boolean;
  imapEnabled: boolean;
  hasSmtp: boolean;
  hasImap: boolean;
  ownerName: string;
};

export type SmtpRow = {
  _id: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  fromName: string;
  fromEmail: string;
  enabled: boolean;
  ownerName: string;
  imap: SmtpImap | null;
};

export type ImapRow = {
  _id: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  enabled: boolean;
  ownerName: string;
};

export type InboxFolderKind =
  | "inbox"
  | "drafts"
  | "sent"
  | "junk"
  | "trash"
  | "archive"
  | "flagged"
  | "all"
  | "custom";

export type InboxMailbox = {
  path: string;
  name: string;
  label: string;
  specialUse: string;
  kind: InboxFolderKind;
  delimiter: string;
  depth: number;
  messages: number;
  unseen: number;
};

export type InboxMessageRow = {
  uid: string;
  subject: string;
  from: string;
  to: string;
  seen: boolean;
  flagged: boolean;
};

export type InboxMessagePage = {
  mailbox: string;
  page: number;
  pageSize: number;
  total: number;
  messages: InboxMessageRow[];
};

export type InboxAttachment = {
  index: number;
  filename: string;
  contentType: string;
  size: number;
  inline: boolean;
};

export type InboxMessage = {
  uid: string;
  mailbox: string;
  subject: string;
  from: string;
  to: string;
  cc: string;
  date: string;
  seen: boolean;
  flagged: boolean;
  text: string;
  html: string;
  attachments: InboxAttachment[];
};

export type ContactRow = {
  _id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
};
