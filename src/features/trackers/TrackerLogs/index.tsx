"use client";

import { Breadcrumb, Button, Flex, Popconfirm, Table, Typography } from "antd";
import Link from "next/link";
import { errorMessage } from "@/utils/error";
import { notifyError } from "@/utils/toast";
import { trackerLogColumns } from "./columns";
import { useTrackerLogs } from "./useTrackerLogs";

const { Text } = Typography;

export default function TrackerLogs() {
  const logs = useTrackerLogs();
  const { tag, trackerId, missing, total } = logs;
  const columns = trackerLogColumns(logs.removeLog);

  return (
    <>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Breadcrumb
          items={[
            { title: <Link href="/trackers">Trackers</Link> },
            { title: tag },
          ]}
        />
        {missing ? null : (
          <Popconfirm
            title="Delete all logs for this tracker?"
            okText="Delete"
            cancelText="Cancel"
            disabled={!trackerId || total === 0}
            onConfirm={() =>
              logs.removeAllLogs().catch((error) => {
                notifyError(errorMessage(error, "Could not delete logs"));
              })
            }
          >
            <Button danger disabled={!trackerId || total === 0}>
              Delete all logs
            </Button>
          </Popconfirm>
        )}
      </Flex>
      {missing ? (
        <Text>Tracker not found</Text>
      ) : (
        <Table
          rowKey="_id"
          loading={logs.loading}
          columns={columns}
          dataSource={logs.hits}
          scroll={{ x: 1220 }}
          pagination={{
            current: logs.page,
            pageSize: logs.pageSize,
            total,
            showSizeChanger: false,
            onChange: (nextPage) => {
              if (trackerId) {
                logs.loadPage(trackerId, nextPage);
              }
            },
          }}
        />
      )}
    </>
  );
}
