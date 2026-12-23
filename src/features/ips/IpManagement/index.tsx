"use client";

import { Breadcrumb, Button, Flex, Typography } from "antd";
import IpFormModal from "./IpFormModal";
import IpTable from "./IpTable";
import { useIpManagement } from "./useIpManagement";

const { Text } = Typography;

export default function IpManagement() {
  const page = useIpManagement();
  const currentRegistered = page.rows.some(
    (row) =>
      row.ip === page.currentIp &&
      String(row.ownerId) === String(page.user?.id || ""),
  );

  return (
    <>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Breadcrumb items={[{ title: "IP Management" }]} />
        <Button type="primary" onClick={() => page.openCreate()}>
          Add IP
        </Button>
      </Flex>
      <Flex
        justify="space-between"
        align="center"
        gap={12}
        style={{ marginBottom: 16 }}
      >
        <Text type="secondary">
          Tracker logs are not recorded when the request IP matches a registered IP address.
          {page.currentIp ? ` Your current IP is ${page.currentIp}.` : ""}
        </Text>
        {page.currentIp && !currentRegistered ? (
          <Button onClick={() => page.openCreate(page.currentIp)}>
            Block current IP
          </Button>
        ) : null}
      </Flex>
      <IpTable page={page} />
      <IpFormModal page={page} />
    </>
  );
}
