"use client";

import { Button, Flex, Popconfirm, Table, Tag } from "antd";
import type { Account } from "@/types";
import type { UsersPageState } from "./useUsersPage";

export default function UsersTable({ page }: { page: UsersPageState }) {
  const { user } = page;
  if (!user || user.role !== "admin") {
    return null;
  }
  const columns = [
    {
      title: "Username",
      dataIndex: "username",
      render: (username: string, account: Account) => (
        <Flex gap="small" align="center">
          {username}
          {String(account._id) === String(user.id) ? <Tag>You</Tag> : null}
        </Flex>
      ),
    },
    {
      title: "Email",
      dataIndex: "email",
      render: (email?: string) => email || "—",
    },
    {
      title: "Role",
      dataIndex: "role",
      width: 120,
      render: (role: Account["role"]) =>
        role === "admin" ? <Tag color="blue">Admin</Tag> : <Tag>User</Tag>,
    },
    {
      title: "Actions",
      width: 180,
      render: (_: unknown, account: Account) => {
        const isCurrent = String(account._id) === String(user.id);
        return (
          <Flex gap="small">
            <Button size="small" onClick={() => page.openEdit(account)}>
              Edit
            </Button>
            <Popconfirm
              title="Delete this user?"
              okText="Delete"
              cancelText="Cancel"
              onConfirm={() => page.deleteUser(account)}
            >
              <Button size="small" danger disabled={isCurrent}>
                Delete
              </Button>
            </Popconfirm>
          </Flex>
        );
      },
    },
  ];

  return (
    <Table
      rowKey="_id"
      loading={page.loading}
      columns={columns}
      dataSource={page.users}
      pagination={false}
    />
  );
}
