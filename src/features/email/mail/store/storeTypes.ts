export type StoredAttachment = {
  filename: string;
  contentType: string;
  content: Buffer;
  cid?: string;
  inline?: boolean;
};

export type StoredMessage = {
  fromName: string;
  fromEmail: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments: StoredAttachment[];
};
