"use client";

import {
  App as AntApp,
  Breadcrumb,
  Button,
  Flex,
  Form,
  Input,
  Modal,
  Popconfirm,
  Table,
  Typography,
} from "antd";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { useLiveTrackerHits } from "@/hooks/useLiveTrackerHits";
import type { TrackerRow } from "@/types";

const { Text } = Typography;

function ImageFile({ onChange }: { onChange?: (file: File | null) => void }) {
  return (
    <input
      type="file"
      accept="image/jpeg,image/png,image/gif,image/webp"
      onChange={(event) => onChange?.(event.target.files?.[0] || null)}
    />
  );
}

function formatSize(size: number) {
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

type TrackerFormValues = {
  tag: string;
  file?: File | null;
};

export default function TrackerListPage() {
  const { message } = AntApp.useApp();
  const router = useRouter();
  const [form] = Form.useForm<TrackerFormValues>();
  const messageRef = useRef(message);
  messageRef.current = message;
  const [rows, setRows] = useState<TrackerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TrackerRow | null>(null);
  const seenHits = useRef(new Set<string>());

  const loadImages = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api<TrackerRow[]>("/api/trackers"));
    } catch (error) {
      messageRef.current.error(errorMessage(error, "Could not load trackers"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadImages();
  }, [loadImages]);

  useEffect(() => {
    if (!open) {
      return;
    }
    if (editing) {
      form.setFieldsValue({ tag: editing.tag, file: undefined });
    } else {
      form.resetFields();
    }
  }, [open, editing, form]);

  useLiveTrackerHits((hit) => {
    if (seenHits.current.has(hit._id)) {
      return;
    }
    seenHits.current.add(hit._id);
    setRows((current) =>
      current.map((row) =>
        row._id === hit.trackerId
          ? { ...row, hitCount: row.hitCount + 1 }
          : row,
      ),
    );
  });

  const close = () => {
    setOpen(false);
    setEditing(null);
  };

  const openCreate = () => {
    setEditing(null);
    setOpen(true);
  };

  const openEdit = (row: TrackerRow) => {
    setEditing(row);
    setOpen(true);
  };

  const saveImage = async (values: TrackerFormValues) => {
    const body = new FormData();
    body.append("tag", values.tag.trim());
    if (values.file) {
      body.append("image", values.file);
    }

    setSaving(true);
    try {
      if (editing) {
        await api(`/api/trackers/${editing._id}`, { method: "PUT", form: body });
        message.success("Tracker updated");
      } else {
        await api("/api/trackers", { method: "POST", form: body });
        message.success("Tracker added");
      }
      close();
      await loadImages();
    } catch (error) {
      message.error(
        errorMessage(
          error,
          editing ? "Could not update tracker" : "Could not add tracker",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteImage = async (row: TrackerRow) => {
    try {
      await api(`/api/trackers/${row._id}`, { method: "DELETE" });
      message.success("Tracker deleted");
      await loadImages();
    } catch (error) {
      message.error(errorMessage(error, "Could not delete tracker"));
    }
  };

  const columns = [
    { title: "Tag", dataIndex: "tag" },
    {
      title: "File",
      render: (_: unknown, row: TrackerRow) => row.image?.originalName || "—",
    },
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
    <>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Breadcrumb items={[{ title: "Trackers" }]} />
        <Button type="primary" onClick={openCreate}>
          Add tracker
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
        title={editing ? "Edit tracker" : "Add tracker"}
        open={open}
        okText={editing ? "Save" : "Add"}
        confirmLoading={saving}
        onOk={() => form.submit()}
        onCancel={close}
        destroyOnHidden
      >
        <Form<TrackerFormValues>
          form={form}
          layout="vertical"
          requiredMark={false}
          onFinish={saveImage}
        >
          <Form.Item
            name="tag"
            label="Tag"
            rules={[
              { required: true, whitespace: true, message: "Tag is required" },
              { max: 80, message: "Tag is too long" },
            ]}
          >
            <Input autoFocus autoComplete="off" placeholder="Tag" />
          </Form.Item>
          <Form.Item
            name="file"
            label="Image"
            extra={
              editing?.image
                ? `Current file: ${editing.image.originalName}. Leave empty to keep it.`
                : "JPEG, PNG, GIF, or WebP. 5MB max. Leave empty to use the default image."
            }
          >
            <ImageFile />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
