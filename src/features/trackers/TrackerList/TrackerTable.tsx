"use client";

import { Button, Flex, Popconfirm, Table, Typography } from "antd";
import { formatSize } from "@/utils/formatSize";
import type { TrackerRow } from "@/types";
import type { TrackerListState } from "./useTrackerList";

const { Text } = Typography;

export default function TrackerTable({ trackers }: { trackers: TrackerListState }) {
  const { user, router, openEdit, deleteImage } = trackers;
  const columns = [
    ...(user?.role === "admin"
      ? [
          {
            title: "Owner",
            dataIndex: "ownerName",
            render: (value: string) => value || "—",
          },
        ]
      : []),
    { title: "Tag", dataIndex: "tag" },
    {
      title: "Size",
      width: 110,
      render: (_: unknown, row: TrackerRow) =>
        row.image ? formatSize(row.image.size) : "—",
    },
    {
      title: "Hits",
      width: 80,
      dataIndex: "hitCount",
      render: (value?: number) => value || 0,
    },
    {
      title: "URL",
      render: (_: unknown, row: TrackerRow) =>
        row.image ? (
          <Text
            copyable={{ text: row.image.url }}
            ellipsis
            style={{ maxWidth: 280 }}
          >
            {row.image.url}
          </Text>
        ) : (
          "—"
        ),
    },
    {
      title: "Actions",
      width: 220,
      render: (_: unknown, row: TrackerRow) => (
        <Flex gap="small">
          <Button
            size="small"
            onClick={() =>
              router.push(`/trackers/${encodeURIComponent(row.tag)}`)
            }
          >
            Logs
          </Button>
          <Button size="small" onClick={() => openEdit(row)}>
            Edit
          </Button>
          <Popconfirm
            title="Delete this tracker?"
            okText="Delete"
            cancelText="Cancel"
            onConfirm={() => deleteImage(row)}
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
      loading={trackers.loading}
      columns={columns}
      dataSource={trackers.rows}
      pagination={false}
    />
  );
}
