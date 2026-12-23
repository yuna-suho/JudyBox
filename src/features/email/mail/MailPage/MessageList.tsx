"use client";

import {
  DeleteOutlined,
  FlagOutlined,
  MailOutlined,
} from "@ant-design/icons";
import { Button, Empty, Flex, Popconfirm, Table } from "antd";
import { useMemo } from "react";
import { formatKst } from "@/utils/kst";
import type { MailPageState } from "./useMailPage";
import css from "./index.module.css";

function SelectionActions({ mail }: { mail: MailPageState }) {
  const disabled = mail.selectedUids.length === 0;
  return (
    <Flex gap="small" wrap="wrap" className={css.actions}>
      {mail.canManageImap ? (
        <>
          <Button
            size="small"
            icon={<MailOutlined />}
            disabled={disabled}
            loading={mail.acting}
            onClick={() => {
              void mail.updateFlags({ seen: true });
            }}
          >
            Mark read
          </Button>
          <Button
            size="small"
            disabled={disabled}
            loading={mail.acting}
            onClick={() => {
              void mail.updateFlags({ seen: false });
            }}
          >
            Mark unread
          </Button>
          <Button
            size="small"
            icon={<FlagOutlined />}
            disabled={disabled}
            loading={mail.acting}
            onClick={() => {
              void mail.updateFlags({ flagged: true });
            }}
          >
            Flag
          </Button>
          <Button
            size="small"
            disabled={disabled}
            loading={mail.acting}
            onClick={() => {
              void mail.updateFlags({ flagged: false });
            }}
          >
            Unflag
          </Button>
        </>
      ) : null}
      {mail.canMove ? (
        <Button
          size="small"
          disabled={disabled}
          loading={mail.acting}
          onClick={() => {
            mail.setMoveTarget("");
            mail.setMoveOpen(true);
          }}
        >
          Move
        </Button>
      ) : null}
      <Popconfirm
        title="Delete the selected messages?"
        okText="Delete"
        cancelText="Cancel"
        disabled={disabled}
        onConfirm={() => {
          void mail.deleteSelected();
        }}
      >
        <Button size="small" danger icon={<DeleteOutlined />} disabled={disabled} loading={mail.acting}>
          Delete
        </Button>
      </Popconfirm>
    </Flex>
  );
}

export default function MessageList({ mail }: { mail: MailPageState }) {
  const { canManageImap, showRecipient } = mail;
  const messageColumns = useMemo(
    () => [
      ...(canManageImap
        ? [
            {
              title: "",
              dataIndex: "flagged",
              width: 36,
              render: (value: boolean) =>
                value ? <FlagOutlined style={{ color: "#faad14" }} /> : null,
            },
          ]
        : []),
      {
        title: showRecipient ? "To" : "From",
        dataIndex: showRecipient ? "to" : "from",
        ellipsis: true,
      },
      { title: "Subject", dataIndex: "subject", ellipsis: true },
      {
        title: "Date",
        dataIndex: "date",
        width: 210,
        render: (value: string) => formatKst(value) || "—",
      },
    ],
    [canManageImap, showRecipient],
  );

  return (
    <div>
      <SelectionActions mail={mail} />
      <Table
        rowKey="uid"
        loading={mail.mailLoading}
        columns={messageColumns}
        dataSource={mail.list?.messages || []}
        locale={{ emptyText: <Empty description="No messages" /> }}
        rowSelection={{
          selectedRowKeys: mail.selectedUids,
          onChange: (keys) => mail.setSelectedUids(keys.map(String)),
        }}
        rowClassName={(row) => (row.seen ? "" : css.unread)}
        onRow={(row) => ({
          onClick: (event) => {
            const target = event.target as HTMLElement;
            if (target.closest(".ant-table-selection-column")) {
              return;
            }
            void mail.openMail(row);
          },
          style: { cursor: "pointer" },
        })}
        pagination={{
          current: mail.list?.page || mail.page,
          pageSize: mail.list?.pageSize || 10,
          total: mail.list?.total || 0,
          showSizeChanger: false,
          hideOnSinglePage: false,
          showTotal: (total, range) => `${range[0]}-${range[1]} of ${total}`,
          onChange: (next) => mail.setPage(next),
        }}
      />
    </div>
  );
}
