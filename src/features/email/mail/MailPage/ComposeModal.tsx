"use client";

import { PaperClipOutlined, SendOutlined } from "@ant-design/icons";
import { Button, Flex, Form, Input, Modal, Upload, type UploadFile } from "antd";
import HtmlEditor from "@/features/email/mail/compose/HtmlEditor";
import ContactPicker from "./ContactPicker";
import { emailHtmlIsEmpty } from "@/features/email/mail/compose/html";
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
        onFinish={mail.send}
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
          <HtmlEditor />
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
    </Modal>
  );
}
