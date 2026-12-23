"use client";

import { Button, Flex, Typography } from "antd";
import UserFormModal from "@/features/users/UserFormModal";
import UsersTable from "./UsersTable";
import { useUsersPage } from "./useUsersPage";

const { Title } = Typography;

export default function UsersPage() {
  const page = useUsersPage();

  if (!page.user || page.user.role !== "admin") {
    return null;
  }

  return (
    <>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          Users
        </Title>
        <Button type="primary" onClick={page.openCreate}>
          Add User
        </Button>
      </Flex>
      <UsersTable page={page} />
      <UserFormModal
        title="Edit User"
        open={Boolean(page.editing)}
        okText="Save"
        confirmLoading={page.saving}
        form={page.form}
        onFinish={page.saveUser}
        onCancel={page.closeEdit}
        role
      />
      <UserFormModal
        title="Add User"
        open={page.creating}
        okText="Add"
        confirmLoading={page.saving}
        form={page.createForm}
        initialValues={{ role: "user" }}
        onFinish={page.createUser}
        onCancel={page.closeCreate}
        password
        role
      />
    </>
  );
}
