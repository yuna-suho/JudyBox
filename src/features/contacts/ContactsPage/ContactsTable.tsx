"use client";

import { Button, Empty, Flex, Popconfirm, Table } from "antd";
import type { ContactRow } from "@/types";
import type { ContactsPageState } from "./useContactsPage";

export default function ContactsTable({ page }: { page: ContactsPageState }) {
  const columns = [
    { title: "Name", dataIndex: "name" },
    { title: "Email", dataIndex: "email" },
    {
      title: "Actions",
      width: 240,
      render: (_: unknown, row: ContactRow) => (
        <Flex gap="small">
          <Button size="small" onClick={() => page.sendMail([row.email])}>
            Send
          </Button>
          <Button size="small" onClick={() => page.openEdit(row)}>
            Edit
          </Button>
          <Popconfirm
            title="Delete this contact?"
            okText="Delete"
            cancelText="Cancel"
            onConfirm={() => page.deleteContact(row)}
          >
            <Button size="small" danger>
              Delete
            </Button>
          </Popconfirm>
        </Flex>
      ),
    },
  ];

  return (
    <Table
      rowKey="_id"
      loading={page.loading}
      columns={columns}
      dataSource={page.rows}
      pagination={{ pageSize: 10, hideOnSinglePage: true }}
      locale={{ emptyText: <Empty description="No contacts" /> }}
    />
  );
}
