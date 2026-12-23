"use client";

import { Button, Popconfirm, Typography } from "antd";
import { errorMessage } from "@/utils/error";
import { formatKst } from "@/utils/kst";
import { notifyError } from "@/utils/toast";
import type { TrackerHitRow } from "@/types";

const { Text } = Typography;

function textOrDash(value?: string) {
  return value ? value : "—";
}

function formatSeen(value?: string) {
  return formatKst(value) || "—";
}

const logColumns = [
  {
    title: "Time",
    dataIndex: "seenAt",
    width: 210,
    render: (value: string) => formatSeen(value),
  },
  {
    title: "IP",
    dataIndex: "ip",
    width: 140,
    render: (value: string) => textOrDash(value),
  },
  {
    title: "Browser",
    dataIndex: "browser",
    width: 160,
    render: (value: string) => textOrDash(value),
  },
  {
    title: "OS",
    dataIndex: "os",
    width: 140,
    render: (value: string) => textOrDash(value),
  },
  {
    title: "Device",
    dataIndex: "device",
    width: 110,
    render: (value: string) => textOrDash(value),
  },
  {
    title: "Language",
    dataIndex: "language",
    width: 110,
    render: (value: string) => textOrDash(value),
  },
  {
    title: "Referer",
    dataIndex: "referer",
    render: (value: string) =>
      value ? (
        <Text ellipsis style={{ maxWidth: 360 }}>
          {value}
        </Text>
      ) : (
        "—"
      ),
  },
];

export function trackerLogColumns(removeLog: (row: TrackerHitRow) => Promise<void>) {
  return [
    ...logColumns,
    {
      title: "Actions",
      width: 110,
      fixed: "right" as const,
      render: (_: unknown, row: TrackerHitRow) => (
        <Popconfirm
          title="Delete this log?"
          okText="Delete"
          cancelText="Cancel"
          getPopupContainer={() => document.body}
          onConfirm={() =>
            removeLog(row).catch((error) => {
              notifyError(errorMessage(error, "Could not delete log"));
            })
          }
        >
          <Button size="small" danger>
            Delete
          </Button>
        </Popconfirm>
      ),
    },
  ];
}
