"use client";

import { PaperClipOutlined, SendOutlined } from "@ant-design/icons";
import {
  Button,
  Card,
  Form,
  Input,
  Select,
  Spin,
  Typography,
  Upload,
  type UploadFile,
} from "antd";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import HtmlEditor from "@/features/email/HtmlEditor";
import { emailHtmlIsEmpty } from "@/features/email/html";
import {
  ATTACHMENT_BYTES,
  ATTACHMENT_LIMIT,
  ATTACHMENT_TOTAL_BYTES,
} from "@/features/email/limits";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError, notifySuccess } from "@/utils/toast";
import { useSession } from "@/hooks/useSession";
import type { SmtpRow } from "@/types";

const { Title, Text } = Typography;

type EmailFormValues = {
  smtpId: string;
  to: string;
  subject: string;
  html: string;
  attachments?: UploadFile[];
};

const RECIPIENT_LIMIT = 20;

function recipientsOf(value: string) {
  return value
    .split(/[,;\n]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function isEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function fileListOf(event: { fileList?: UploadFile[] } | UploadFile[]) {
  if (Array.isArray(event)) {
    return event;
  }
  return event.fileList || [];
}

function attachmentError(files: UploadFile[]) {
  if (files.length > ATTACHMENT_LIMIT) {
    return "Too many attachments";
  }
  let total = 0;
  for (const file of files) {
    const size = file.size || 0;
    if (!size) {
      return "Attachment is empty";
    }
    if (size > ATTACHMENT_BYTES) {
      return "Attachment is too large";
    }
    total += size;
    if (total > ATTACHMENT_TOTAL_BYTES) {
      return "Attachments are too large";
    }
  }
  return "";
}

function serverLabel(server: SmtpRow) {
  const from = server.fromName
    ? `${server.fromName} <${server.fromEmail}>`
    : server.fromEmail;
  return `${from} (${server.host}:${server.port})`;
}

export default function EmailPage() {
  const { user } = useSession();
  const router = useRouter();
  const [form] = Form.useForm<EmailFormValues>();
  const [servers, setServers] = useState<SmtpRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadServers = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await api<SmtpRow[]>("/api/smtp");
      setServers(rows.filter((row) => row.enabled));
    } catch (error) {
      notifyError(errorMessage(error, "Could not load SMTP servers"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadServers();
    }
  }, [loadServers, user]);

  const send = async (values: EmailFormValues) => {
    setSending(true);
    try {
      const body = new FormData();
      body.append("smtpId", values.smtpId);
      body.append("to", values.to.trim());
      body.append("subject", values.subject.trim());
      body.append("html", values.html);
      for (const file of values.attachments || []) {
        if (file.originFileObj) {
          body.append("attachment", file.originFileObj, file.name);
        }
      }
      await api("/api/email", { method: "POST", form: body });
      form.resetFields(["to", "subject", "html", "attachments"]);
      notifySuccess("Email sent");
    } catch (error) {
      notifyError(errorMessage(error, "Could not send the email"));
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <>
      <Title level={3} style={{ marginTop: 0 }}>
        Email
      </Title>
      <Text type="secondary">
        Write a message and send it from an enabled SMTP server.
      </Text>
      {loading ? (
        <div style={{ marginTop: 24 }}>
          <Spin />
        </div>
      ) : servers.length === 0 ? (
        <Card style={{ width: "100%", maxWidth: 720, marginTop: 16 }}>
          <Text>Enable an SMTP server before sending email.</Text>
          <div style={{ marginTop: 16 }}>
            <Button type="primary" onClick={() => router.push("/smtp")}>
              SMTP Management
            </Button>
          </div>
        </Card>
      ) : (
        <Card style={{ width: "100%", maxWidth: 720, marginTop: 16 }}>
          <Form<EmailFormValues>
            form={form}
            layout="vertical"
            requiredMark={false}
            initialValues={{ smtpId: servers[0]?._id }}
            onFinish={send}
          >
            <Form.Item
              name="smtpId"
              label="From"
              rules={[{ required: true, message: "Choose an SMTP server" }]}
            >
              <Select
                options={servers.map((server) => ({
                  value: server._id,
                  label: serverLabel(server),
                }))}
              />
            </Form.Item>
            <Form.Item
              name="to"
              label="To"
              rules={[
                {
                  validator(_, value: string | undefined) {
                    const recipients = recipientsOf(value || "");
                    if (recipients.length === 0) {
                      return Promise.reject(new Error("Recipient is required"));
                    }
                    if (recipients.length > RECIPIENT_LIMIT) {
                      return Promise.reject(new Error("Too many recipients"));
                    }
                    if (recipients.some((email) => !isEmail(email))) {
                      return Promise.reject(
                        new Error("Recipient email is invalid"),
                      );
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <Input
                autoComplete="off"
                placeholder="recipient@example.com"
              />
            </Form.Item>
            <Form.Item
              name="subject"
              label="Subject"
              rules={[
                {
                  required: true,
                  whitespace: true,
                  message: "Subject is required",
                },
                { max: 200, message: "Subject is too long" },
              ]}
            >
              <Input autoComplete="off" placeholder="Subject" />
            </Form.Item>
            <Form.Item
              name="html"
              label="Message"
              rules={[
                {
                  validator(_, value: string | undefined) {
                    if (emailHtmlIsEmpty(value || "")) {
                      return Promise.reject(new Error("Message is required"));
                    }
                    if ((value || "").length > 50000) {
                      return Promise.reject(new Error("Message is too long"));
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <HtmlEditor />
            </Form.Item>
            <Form.Item
              name="attachments"
              label="Attachments"
              valuePropName="fileList"
              getValueFromEvent={fileListOf}
              extra="Up to 10 files. 10MB each, 25MB total."
              rules={[
                {
                  validator(_, value: UploadFile[] | undefined) {
                    const message = attachmentError(value || []);
                    return message
                      ? Promise.reject(new Error(message))
                      : Promise.resolve();
                  },
                },
              ]}
            >
              <Upload multiple beforeUpload={() => false} maxCount={ATTACHMENT_LIMIT}>
                <Button icon={<PaperClipOutlined />} htmlType="button">
                  Add files
                </Button>
              </Upload>
            </Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              icon={<SendOutlined />}
              loading={sending}
            >
              Send
            </Button>
          </Form>
        </Card>
      )}
    </>
  );
}
