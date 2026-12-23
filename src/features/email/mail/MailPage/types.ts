import type { UploadFile } from "antd";

export type ComposeValues = {
  smtpId: string;
  to: string;
  subject: string;
  html: string;
  attachments?: UploadFile[];
};
