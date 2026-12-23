"use client";

import { Button, Flex, Popconfirm, Table } from "antd";
import { formatKst } from "@/utils/kst";
import type { BlockedIpRow } from "@/types";
import type { IpManagementState } from "./useIpManagement";

export default function IpTable({ page }: { page: IpManagementState }) {
  const columns = [
    ...(page.user?.role === "admin"
      ? [
          {
            title: "Owner",
            dataIndex: "ownerName",
            render: (value: string) => value || "—",
          },
        ]
      : []),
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
      render: (_: unknown, row: BlockedIpRow) => (
        <Flex gap="small">
          <Button size="small" onClick={() => page.openEdit(row)}>
            Edit
          </Button>
          <Popconfirm
            title="Delete this IP address?"
            okText="Delete"
            cancelText="Cancel"
            onConfirm={() => page.deleteIp(row)}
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
    />
  );
}
