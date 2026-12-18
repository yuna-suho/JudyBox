"use client";

import {
  App as AntApp,
  Button,
  Flex,
  Form,
  Popconfirm,
  Table,
  Tag,
  Typography,
} from "antd";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { useSession } from "@/hooks/useSession";
import UserFormModal, {
  type UserFormValues,
} from "@/features/users/UserFormModal";
import type { Account } from "@/types";

const { Title } = Typography;

export default function UsersPage() {
  const { message } = AntApp.useApp();
  const { user, setUser } = useSession();
  const router = useRouter();
  const [form] = Form.useForm<UserFormValues>();
  const [createForm] = Form.useForm<UserFormValues>();
  const [users, setUsers] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Account | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user && user.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [user, router]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await api<Account[]>("/api/users"));
    } catch (error) {
      message.error(errorMessage(error, "Could not load users"));
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    if (user?.role === "admin") {
      loadUsers();
    }
  }, [loadUsers, user?.role]);

  useEffect(() => {
    if (!editing) {
      return;
    }
    form.setFieldsValue({
      username: editing.username,
      email: editing.email,
      role: editing.role || "user",
    });
  }, [editing, form]);

  const openEdit = (account: Account) => {
    setEditing(account);
  };

  const closeEdit = () => {
    setEditing(null);
  };

  const saveUser = async (values: UserFormValues) => {
    if (!editing || !user) {
      return;
    }
    setSaving(true);
    try {
      await api(`/api/users/${editing._id}`, {
        method: "PUT",
        body: {
          username: values.username,
          email: values.email,
          role: values.role,
        },
      });
      if (String(editing._id) === String(user.id)) {
        setUser({
          id: user.id,
          username: values.username.trim(),
          email: values.email?.trim() || "",
          role: values.role || user.role,
        });
      }
      message.success("User updated");
      closeEdit();
      await loadUsers();
    } catch (error) {
      message.error(errorMessage(error, "Could not update user"));
    } finally {
      setSaving(false);
    }
  };

  const openCreate = () => {
    setCreating(true);
  };

  const closeCreate = () => {
    setCreating(false);
  };

  const createUser = async (values: UserFormValues) => {
    setSaving(true);
    try {
      await api("/api/users", {
        method: "POST",
        body: {
          username: values.username,
          email: values.email,
          password: values.password,
          role: values.role,
        },
      });
      message.success("Account added");
      closeCreate();
      await loadUsers();
    } catch (error) {
      message.error(errorMessage(error, "Could not add account"));
    } finally {
      setSaving(false);
    }
  };

  const deleteUser = async (account: Account) => {
    try {
      await api(`/api/users/${account._id}`, { method: "DELETE" });
      message.success("User deleted");
      await loadUsers();
    } catch (error) {
      message.error(errorMessage(error, "Could not delete user"));
    }
  };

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
            <Button size="small" onClick={() => openEdit(account)}>
              Edit
            </Button>
            <Popconfirm
              title="Delete this user?"
              okText="Delete"
              cancelText="Cancel"
              onConfirm={() => deleteUser(account)}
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
    <>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          Users
        </Title>
        <Button type="primary" onClick={openCreate}>
          Add User
        </Button>
      </Flex>
      <Table
        rowKey="_id"
        loading={loading}
        columns={columns}
        dataSource={users}
        pagination={false}
      />
      <UserFormModal
        title="Edit User"
        open={Boolean(editing)}
        okText="Save"
        confirmLoading={saving}
        form={form}
        onFinish={saveUser}
        onCancel={closeEdit}
        role
      />
      <UserFormModal
        title="Add User"
        open={creating}
        okText="Add"
        confirmLoading={saving}
        form={createForm}
        initialValues={{ role: "user" }}
        onFinish={createUser}
        onCancel={closeCreate}
        password
        role
      />
    </>
  );
}
