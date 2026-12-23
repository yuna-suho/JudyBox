"use client";

import { PaperClipOutlined, SendOutlined } from "@ant-design/icons";
import {
  Button,
  Flex,
  Form,
  Input,
  Modal,
  Typography,
  Upload,
  type UploadFile,
} from "antd";
import { useCallback, useRef, useState } from "react";
import HtmlEditor, {
  type HtmlEditorHandle,
} from "@/features/email/mail/compose/HtmlEditor";
import ContactPicker from "./ContactPicker";
import { countTrackerImages, emailHtmlIsEmpty } from "@/features/email/mail/compose/html";
import { ATTACHMENT_LIMIT } from "@/features/email/mail/compose/limits";
import { attachmentError, fileListOf } from "./helpers";
import type { ComposeValues } from "./types";
import type { MailPageState } from "./useMailPage";
import css from "./index.module.css";

function ComposeFooter({ mail }: { mail: MailPageState }) {
  return (
    <Flex justify="flex-end" gap="small">
      <Button
        onClick={() => {
          void mail.closeCompose();
        }}
      >
        Close
      </Button>
      {mail.canCompose ? (
        <Button
          type="primary"
          htmlType="submit"
          icon={<SendOutlined />}
          loading={mail.sending}
        >
          Send
        </Button>
      ) : (
        <Button
          type="primary"
          onClick={() => {
            void mail.closeCompose();
          }}
        >
          Save draft
        </Button>
      )}
    </Flex>
  );
}

export default function ComposeModal({ mail }: { mail: MailPageState }) {
  const to = Form.useWatch("to", mail.composeForm);
  const editorRef = useRef<HtmlEditorHandle | null>(null);
  const [pendingSend, setPendingSend] = useState<ComposeValues | null>(null);
  const rememberEditor = useCallback((handle: HtmlEditorHandle | null) => {
    editorRef.current = handle;
  }, []);

  const requestSend = (values: ComposeValues) => {
    if (countTrackerImages(values.html || "") === 0) {
      setPendingSend(values);
      return;
    }
    void mail.send(values);
  };

  const sendWithoutTracker = () => {
    if (!pendingSend) {
      return;
    }
    const values = pendingSend;
    setPendingSend(null);
    void mail.send(values);
  };

  const insertTrackerAndSend = () => {
    setPendingSend(null);
    editorRef.current?.openTracker(() => {
      void mail.send(mail.composeForm.getFieldsValue(true) as ComposeValues);
    });
  };

  return (
    <Modal
      title="Compose"
      open={mail.composeOpen}
      footer={null}
      onCancel={() => {
        void mail.closeCompose();
      }}
      width={720}
    >
      <Form<ComposeValues>
        form={mail.composeForm}
        layout="vertical"
        requiredMark={false}
        onFinish={requestSend}
      >
        <Form.Item name="smtpId" hidden>
          <Input />
        </Form.Item>
        <Form.Item label="To" required>
          <Flex gap="small" align="center">
            <Form.Item
              name="to"
              noStyle
              rules={[{ required: true, message: "Recipient is required" }]}
            >
              <Input autoComplete="off" placeholder="recipient@example.com" />
            </Form.Item>
            <ContactPicker
              value={to}
              onSelect={(next) => mail.composeForm.setFieldValue("to", next)}
            />
          </Flex>
        </Form.Item>
        <Form.Item
          name="subject"
          label="Subject"
          rules={[{ required: true, message: "Subject is required" }]}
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
                return Promise.resolve();
              },
            },
          ]}
        >
          <HtmlEditor onReady={rememberEditor} />
        </Form.Item>
        <Form.Item
          name="attachments"
          label="Attachments"
          valuePropName="fileList"
          getValueFromEvent={fileListOf}
          rules={[
            {
              validator(_, value: UploadFile[] | undefined) {
                const text = attachmentError(value || []);
                return text
                  ? Promise.reject(new Error(text))
                  : Promise.resolve();
              },
            },
          ]}
        >
          <Upload.Dragger
            className={css.attach}
            multiple
            beforeUpload={() => false}
            maxCount={ATTACHMENT_LIMIT}
          >
            <PaperClipOutlined /> Drop files here or click to add
          </Upload.Dragger>
        </Form.Item>
        <ComposeFooter mail={mail} />
      </Form>
      <Modal
        title="No tracker image"
        open={Boolean(pendingSend)}
        onCancel={() => setPendingSend(null)}
        footer={
          <Flex justify="flex-end" gap="small">
            <Button onClick={() => setPendingSend(null)}>Cancel</Button>
            <Button onClick={sendWithoutTracker}>Send without tracker</Button>
            <Button type="primary" onClick={insertTrackerAndSend}>
              Insert tracker and send
            </Button>
          </Flex>
        }
      >
        <Typography.Text>
          No tracker image has been inserted in this email. Would you like to
          insert a tracker image before sending, or send it without one?
        </Typography.Text>
      </Modal>
    </Modal>
  );
}
