"use client";

import { DeleteOutlined, DownloadOutlined, FlagOutlined } from "@ant-design/icons";
import { Button, Drawer, Flex, Popconfirm, Spin, Typography } from "antd";
import { inboxDocument } from "@/features/email/mail/inbox/html";
import { formatKst } from "@/utils/kst";
import { formatSize } from "@/utils/formatSize";
import type { InboxMessage } from "@/types";
import { downloadFile } from "./helpers";
import type { MailPageState } from "./useMailPage";

const { Text } = Typography;

function MessageActions({
  mail,
  message,
}: {
  mail: MailPageState;
  message: InboxMessage;
}) {
  return (
    <Flex gap="small" wrap="wrap" style={{ marginBottom: 16 }}>
      {mail.canCompose ? (
        <>
          <Button size="small" onClick={() => mail.replyTo(message, false)}>
            Reply
          </Button>
          <Button size="small" onClick={() => mail.replyTo(message, true)}>
            Reply all
          </Button>
          <Button
            size="small"
            onClick={() => {
              void mail.forwardMessage(message);
            }}
          >
            Forward
          </Button>
        </>
      ) : null}
      {mail.canManageImap ? (
        <>
          <Button
            size="small"
            loading={mail.acting}
            onClick={() => {
              void mail.updateFlags({ seen: false }, [message.uid]);
            }}
          >
            Mark unread
          </Button>
          <Button
            size="small"
            icon={<FlagOutlined />}
            loading={mail.acting}
            onClick={() => {
              void mail.updateFlags({ flagged: !message.flagged }, [message.uid]);
            }}
          >
            {message.flagged ? "Unflag" : "Flag"}
          </Button>
        </>
      ) : null}
      {mail.canMove ? (
        <Button
          size="small"
          loading={mail.acting}
          onClick={() => {
            mail.setSelectedUids([message.uid]);
            mail.setMoveTarget("");
            mail.setMoveOpen(true);
          }}
        >
          Move
        </Button>
      ) : null}
      <Popconfirm
        title="Delete this message?"
        okText="Delete"
        cancelText="Cancel"
        onConfirm={() => {
          void mail.deleteSelected([message.uid]);
        }}
      >
        <Button size="small" danger icon={<DeleteOutlined />} loading={mail.acting}>
          Delete
        </Button>
      </Popconfirm>
    </Flex>
  );
}

function MessageBody({
  mail,
  message,
}: {
  mail: MailPageState;
  message: InboxMessage;
}) {
  return (
    <>
      <Flex vertical gap={4} style={{ marginBottom: 16 }}>
        <Text>
          <Text type="secondary">From </Text>
          {message.from || "—"}
        </Text>
        <Text>
          <Text type="secondary">To </Text>
          {message.to || "—"}
        </Text>
        <Text type="secondary">{formatKst(message.date) || "—"}</Text>
      </Flex>
      {message.html ? (
        <iframe
          title="Message body"
          sandbox=""
          srcDoc={inboxDocument(message.html)}
          style={{
            width: "100%",
            minHeight: 360,
            border: "1px solid #f0f0f0",
            borderRadius: 8,
            background: "#fff",
          }}
        />
      ) : (
        <pre
          style={{
            margin: 0,
            whiteSpace: "pre-wrap",
            fontFamily: "inherit",
          }}
        >
          {message.text || "This message has no body."}
        </pre>
      )}
      {message.attachments.filter((file) => !file.inline).length > 0 ? (
        <Flex vertical gap="small" style={{ marginTop: 16 }}>
          {message.attachments
            .filter((file) => !file.inline)
            .map((file) => (
              <Button
                key={file.index}
                icon={<DownloadOutlined />}
                onClick={() =>
                  downloadFile(
                    `/api/email/accounts/${mail.accountId}/messages/${message.uid}/attachments/${file.index}?mailbox=${encodeURIComponent(mail.mailbox)}`,
                    file.filename,
                  )
                }
              >
                {file.filename} ({formatSize(file.size)})
              </Button>
            ))}
        </Flex>
      ) : null}
    </>
  );
}

export default function MessageDrawer({ mail }: { mail: MailPageState }) {
  const { message } = mail;
  return (
    <Drawer
      title={message?.subject || "Message"}
      open={mail.openMessage}
      size={720}
      onClose={mail.closeMessage}
    >
      {mail.reading || !message ? (
        <Spin />
      ) : (
        <>
          <MessageActions mail={mail} message={message} />
          <MessageBody mail={mail} message={message} />
        </>
      )}
    </Drawer>
  );
}
