"use client";

import { Button, Flex, Typography } from "antd";
import AccountModal from "./AccountModal";
import AccountsTable from "./AccountsTable";
import { useAccountsPage } from "./useAccountsPage";

const { Title } = Typography;

export default function AccountsPage() {
  const page = useAccountsPage();

  if (!page.user) {
    return null;
  }

  return (
    <>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          Accounts
        </Title>
        <Button type="primary" onClick={page.openCreate}>
          Add account
        </Button>
      </Flex>
      <AccountsTable page={page} />
      <AccountModal page={page} />
    </>
  );
}
