"use client";

import {
  Button,
  Flex,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Switch,
  Table,
  Tag,
  Typography,
} from "antd";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError, notifySuccess } from "@/utils/toast";
import { useSession } from "@/hooks/useSession";
import type { SmtpRow } from "@/types";

const { Title } = Typography;

type SmtpFormValues = {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password?: string;
  fromName?: string;
  fromEmail: string;
  enabled: boolean;
};

const createDefaults: SmtpFormValues = {
  host: "",
  port: 587,
  secure: false,
  username: "",
  password: "",
  fromName: "",
  fromEmail: "",
  enabled: false,
};

export default function SmtpManagementPage() {
  const { user } = useSession();
  const router = useRouter();
  const [form] = Form.useForm<SmtpFormValues>();
  const [rows, setRows] = useState<SmtpRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SmtpRow | null>(null);

  useEffect(() => {
    if (user && user.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [user, router]);

  const loadServers = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api<SmtpRow[]>("/api/smtp"));
    } catch (error) {
      notifyError(errorMessage(error, "Could not load SMTP servers"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      loadServers();
    }
  }, [loadServers, user?.role]);

  useEffect(() => {
    if (!open) {
      return;
    }
    if (editing) {
      form.setFieldsValue({
        host: editing.host,
        port: editing.port,
        secure: editing.secure,
        username: editing.username,
        password: "",
        fromName: editing.fromName,
        fromEmail: editing.fromEmail,
        enabled: editing.enabled,
      });
      return;
    }
    form.setFieldsValue(createDefaults);
  }, [open, editing, form]);

  const close = () => {
    setOpen(false);
    setEditing(null);
  };

  const openCreate = () => {
    setEditing(null);
    setOpen(true);
  };

  const openEdit = (row: SmtpRow) => {
    setEditing(row);
    setOpen(true);
  };

  const saveServer = async (values: SmtpFormValues) => {
    const body = {
      host: values.host.trim(),
      port: values.port,
      secure: values.secure === true,
      username: values.username.trim(),
      password: values.password || "",
      fromName: values.fromName?.trim() || "",
      fromEmail: values.fromEmail.trim(),
      enabled: values.enabled === true,
    };
    setSaving(true);
    try {
      if (editing) {
        await api(`/api/smtp/${editing._id}`, { method: "PUT", body });
        notifySuccess("SMTP server updated");
      } else {
        await api("/api/smtp", { method: "POST", body });
        notifySuccess("SMTP server added");
      }
      close();
      await loadServers();
    } catch (error) {
      notifyError(
        errorMessage(
          error,
          editing ? "Could not update SMTP server" : "Could not add SMTP server",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteServer = async (row: SmtpRow) => {
    try {
      await api(`/api/smtp/${row._id}`, { method: "DELETE" });
      notifySuccess("SMTP server deleted");
      await loadServers();
    } catch (error) {
      notifyError(errorMessage(error, "Could not delete SMTP server"));
    }
  };

  if (!user || user.role !== "admin") {
    return null;
  }

  const columns = [
    { title: "Host", dataIndex: "host" },
    { title: "Port", dataIndex: "port", width: 90 },
    { title: "Username", dataIndex: "username" },
    {
      title: "From",
      render: (_: unknown, row: SmtpRow) =>
        row.fromName ? `${row.fromName} <${row.fromEmail}>` : row.fromEmail,
    },
    {
      title: "Security",
      width: 120,
      render: (_: unknown, row: SmtpRow) =>
        row.secure ? <Tag color="blue">SSL/TLS</Tag> : <Tag>STARTTLS</Tag>,
    },
    {
      title: "Status",
      width: 120,
      render: (_: unknown, row: SmtpRow) =>
        row.enabled ? <Tag color="green">Enabled</Tag> : <Tag>Disabled</Tag>,
    },
    {
      title: "Actions",
      width: 180,
      render: (_: unknown, row: SmtpRow) => (
        <Flex gap="small">
          <Button size="small" onClick={() => openEdit(row)}>
            Edit
          </Button>
          <Popconfirm
            title="Delete this SMTP server?"
            okText="Delete"
            cancelText="Cancel"
            onConfirm={() => deleteServer(row)}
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
    <>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          SMTP
        </Title>
        <Button type="primary" onClick={openCreate}>
          Add SMTP
        </Button>
      </Flex>
      <Table
        rowKey="_id"
        loading={loading}
        columns={columns}
        dataSource={rows}
        pagination={false}
      />
      <Modal
        title={editing ? "Edit SMTP" : "Add SMTP"}
        open={open}
        okText={editing ? "Save" : "Add"}
        confirmLoading={saving}
        onOk={() => form.submit()}
        onCancel={close}
        destroyOnHidden
        width={560}
      >
        <Form<SmtpFormValues>
          form={form}
          layout="vertical"
          requiredMark={false}
          initialValues={
            editing
              ? {
                  host: editing.host,
                  port: editing.port,
                  secure: editing.secure,
                  username: editing.username,
                  password: "",
                  fromName: editing.fromName,
                  fromEmail: editing.fromEmail,
                  enabled: editing.enabled,
                }
              : createDefaults
          }
          onFinish={saveServer}
        >
          <Form.Item name="enabled" label="Enabled" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item
            name="host"
            label="Host"
            rules={[
              { required: true, whitespace: true, message: "Host is required" },
              { max: 253, message: "Host is too long" },
            ]}
          >
            <Input autoComplete="off" placeholder="smtp.example.com" />
          </Form.Item>
          <Form.Item
            name="port"
            label="Port"
            rules={[
              { required: true, message: "Port is required" },
              {
                type: "number",
                min: 1,
                max: 65535,
                message: "Port must be between 1 and 65535",
              },
            ]}
          >
            <InputNumber
              min={1}
              max={65535}
              precision={0}
              style={{ width: "100%" }}
            />
          </Form.Item>
          <Form.Item
            name="secure"
            label="SSL/TLS"
            valuePropName="checked"
            extra="On for port 465. Off uses STARTTLS, usually on port 587."
          >
            <Switch />
          </Form.Item>
          <Form.Item
            name="username"
            label="Username"
            rules={[
              {
                required: true,
                whitespace: true,
                message: "Username is required",
              },
              { max: 320, message: "Username is too long" },
            ]}
          >
            <Input autoComplete="off" placeholder="mail@example.com" />
          </Form.Item>
          <Form.Item
            name="password"
            label="Password"
            extra={
              editing
                ? "Leave empty to keep the current password. The login is checked when you save."
                : "The login is checked when you save."
            }
            rules={
              editing
                ? [{ max: 500, message: "Password is too long" }]
                : [
                    { required: true, message: "Password is required" },
                    { max: 500, message: "Password is too long" },
                  ]
            }
          >
            <Input.Password autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            name="fromName"
            label="From name"
            rules={[{ max: 120, message: "From name is too long" }]}
          >
            <Input autoComplete="off" placeholder="JudyBox" />
          </Form.Item>
          <Form.Item
            name="fromEmail"
            label="From email"
            rules={[
              {
                required: true,
                whitespace: true,
                message: "From email is required",
              },
              { type: "email", message: "From email is invalid" },
              { max: 320, message: "From email is too long" },
            ]}
          >
            <Input autoComplete="off" placeholder="noreply@example.com" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
