"use client";

import { Button, Flex, Popconfirm, Table } from "antd";
import { formatKst } from "@/utils/kst";
import type { BlockedIpRow } from "@/types";
import type { IpManagementState } from "./useIpManagement";

export default function IpTable({ page }: { page: IpManagementState }) {
  const columns = [
    {
      title: "Owner",
      dataIndex: "ownerName",
      render: (value: string) => value || "—",
    },
    { title: "IP address", dataIndex: "ip" },
    {
      title: "Added",
      dataIndex: "createdAt",
      width: 200,
      render: (value: string) => formatKst(value) || "—",
    },
    {
      title: "Actions",
      width: 160,
      render: (_: unknown, row: BlockedIpRow) => {
        const manageable =
          page.user?.role === "admin" ||
          String(row.ownerId) === String(page.user?.id || "");
        return (
          <Flex gap="small">
            <Button
              size="small"
              disabled={!manageable}
              onClick={() => page.openEdit(row)}
            >
              Edit
            </Button>
            <Popconfirm
              title="Delete this IP address?"
              okText="Delete"
              cancelText="Cancel"
              disabled={!manageable}
              onConfirm={() => page.deleteIp(row)}
            >
              <Button size="small" danger disabled={!manageable}>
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
      dataSource={page.rows}
      pagination={{ pageSize: 10, hideOnSinglePage: true }}
    />
  );
}
