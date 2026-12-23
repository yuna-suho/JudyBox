"use client";

import { ReloadOutlined, SendOutlined } from "@ant-design/icons";
import { Button, Flex, Typography } from "antd";
import type { MailPageState } from "./useMailPage";

const { Title } = Typography;

export default function MailHeader({ mail }: { mail: MailPageState }) {
  return (
    <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
      <Title level={3} style={{ margin: 0 }}>
        Mail
      </Title>
      <Flex gap="small">
        <Button
          icon={<ReloadOutlined />}
          onClick={mail.refresh}
          disabled={!mail.accountId || mail.mailLoading}
        >
          Refresh
        </Button>
        <Button
          icon={<SendOutlined />}
          onClick={() => mail.openCompose()}
          disabled={!mail.canCompose}
        >
          Compose
        </Button>
      </Flex>
    </Flex>
  );
}
