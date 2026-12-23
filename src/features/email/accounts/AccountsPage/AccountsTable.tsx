"use client";

import { Button, Empty, Flex, Popconfirm, Switch, Table, Tag } from "antd";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { accountLabel } from "@/features/email/accounts/server/accountLabel";
import type { EmailAccount } from "@/types";
import type { AccountsPageState } from "./useAccountsPage";

export default function AccountsTable({ page }: { page: AccountsPageState }) {
  const router = useRouter();
  const { user, openEdit, deleteAccount, toggleEnabled } = page;
  const columns = useMemo(
    () => [
      ...(user?.role === "admin"
        ? [
            {
              title: "Owner",
              dataIndex: "ownerName",
              render: (value: string) => value || "—",
            },
          ]
        : []),
      {
        title: "Account",
        render: (_: unknown, row: EmailAccount) => accountLabel(row),
      },
      {
        title: "SMTP",
        render: (_: unknown, row: EmailAccount) =>
          row.hasSmtp ? row.smtpServer : "—",
      },
      {
        title: "IMAP",
        render: (_: unknown, row: EmailAccount) =>
          row.hasImap ? row.imapServer : "—",
      },
      {
        title: "Status",
        width: 160,
        render: (_: unknown, row: EmailAccount) => (
          <Flex gap={4} wrap="wrap">
            {row.hasSmtp ? (
              row.smtpEnabled ? (
                <Tag color="green">SMTP</Tag>
              ) : (
                <Tag>SMTP off</Tag>
              )
            ) : null}
            {row.hasImap ? (
              row.imapEnabled ? (
                <Tag color="blue">IMAP</Tag>
              ) : (
                <Tag>IMAP off</Tag>
              )
            ) : null}
          </Flex>
        ),
      },
      {
        title: "Actions",
        width: 300,
        render: (_: unknown, row: EmailAccount) => (
          <Flex gap="small" align="center">
            <Switch
              size="small"
              checked={row.hasSmtp ? row.smtpEnabled : row.imapEnabled}
              onChange={(checked) => toggleEnabled(row, checked)}
              checkedChildren="On"
              unCheckedChildren="Off"
              aria-label="Enabled"
            />
            <Button
              size="small"
              onClick={() => {
                router.push(`/email?account=${encodeURIComponent(row.id)}`);
              }}
            >
              Open
            </Button>
            <Button size="small" onClick={() => openEdit(row)}>
              Edit
            </Button>
            <Popconfirm
              title="Delete this account?"
              okText="Delete"
              cancelText="Cancel"
              onConfirm={() => deleteAccount(row)}
            >
              <Button size="small" danger>
                Delete
              </Button>
            </Popconfirm>
          </Flex>
        ),
      },
    ],
    [user?.role, router, openEdit, deleteAccount, toggleEnabled],
  );

  return (
    <Table
      rowKey="id"
      loading={page.loading}
      columns={columns}
      dataSource={page.accounts}
      pagination={false}
      locale={{
        emptyText: <Empty description="Add an email account to send or read mail." />,
      }}
    />
  );
}
