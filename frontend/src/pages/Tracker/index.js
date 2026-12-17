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
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { errorMessage } from "../../app/api";
import useTrackerStream from "./stream";

const { Text } = Typography;

function ImageFile({ onChange }) {
  return (
    <input
      type="file"
      accept="image/jpeg,image/png,image/gif,image/webp"
      onChange={(event) => onChange?.(event.target.files?.[0] || null)}
    />
  );
}

function formatSize(size) {
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function TrackerList() {
  const { message } = AntApp.useApp();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [baseForm] = Form.useForm();
  const messageRef = useRef(message);
  messageRef.current = message;
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingBase, setSavingBase] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const catchingUp = useRef(false);
  const queuedHits = useRef([]);
  const loadGeneration = useRef(0);

  const applyHitCount = useCallback((event) => {
    setRows((current) =>
      current.map((row) =>
        row._id === event.trackerId ? { ...row, hitCount: event.hitCount } : row,
      ),
    );
  }, []);

  const flushHits = useCallback(() => {
    catchingUp.current = false;
    const events = queuedHits.current.splice(0);
    for (const event of events) {
      applyHitCount(event);
    }
  }, [applyHitCount]);

  const loadImages = useCallback(async (options = {}) => {
    const silent = options.silent === true;
    const generation = ++loadGeneration.current;
    catchingUp.current = true;
    if (!silent) {
      setLoading(true);
    }
    try {
      if (silent) {
        const { data } = await api.get("/trackers");
        if (generation !== loadGeneration.current) {
          return;
        }
        setRows(data);
        return;
      }
      const [{ data }, { data: settings }] = await Promise.all([
        api.get("/trackers"),
        api.get("/trackers/base-url"),
      ]);
      if (generation !== loadGeneration.current) {
        return;
      }
      setRows(data);
      baseForm.setFieldsValue({ baseUrl: settings.baseUrl });
    } catch (error) {
      if (!silent && generation === loadGeneration.current) {
        messageRef.current.error(errorMessage(error, "Could not load trackers"));
      }
    } finally {
      if (generation === loadGeneration.current) {
        flushHits();
        setLoading(false);
      }
    }
  }, [baseForm, flushHits]);

  useEffect(() => {
    loadImages();
  }, [loadImages]);

  useTrackerStream(
    (event) => {
      if (catchingUp.current) {
        queuedHits.current.push(event);
        return;
      }
      applyHitCount(event);
    },
    () => {
      loadImages({ silent: true });
    },
  );

  const close = () => {
    setOpen(false);
    setEditing(null);
    form.resetFields();
  };

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    setOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    form.setFieldsValue({ tag: row.tag, file: undefined });
    setOpen(true);
  };

  const saveBaseUrl = async (values) => {
    setSavingBase(true);
    try {
      const { data } = await api.put("/trackers/base-url", {
        baseUrl: values.baseUrl.trim(),
      });
      baseForm.setFieldsValue({ baseUrl: data.baseUrl });
      message.success("Base URL updated");
      await loadImages();
    } catch (error) {
      message.error(errorMessage(error, "Could not update base URL"));
    } finally {
      setSavingBase(false);
    }
  };

  const saveImage = async (values) => {
    const body = new FormData();
    body.append("tag", values.tag.trim());
    if (values.file) {
      body.append("image", values.file);
    }

    setSaving(true);
    try {
      if (editing) {
        await api.put(`/trackers/${editing._id}`, body);
        message.success("Tracker updated");
      } else {
        await api.post("/trackers", body);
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

  const deleteImage = async (row) => {
    try {
      await api.delete(`/trackers/${row._id}`);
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
      render: (_, row) => row.image?.originalName || "—",
    },
    {
      title: "Size",
      width: 110,
      render: (_, row) => (row.image ? formatSize(row.image.size) : "—"),
    },
    {
      title: "Hits",
      width: 80,
      dataIndex: "hitCount",
      render: (value) => value || 0,
    },
    {
      title: "URL",
      render: (_, row) =>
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
      render: (_, row) => (
        <Flex gap="small">
          <Button
            size="small"
            onClick={() => navigate(`/trackers/${encodeURIComponent(row.tag)}`)}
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
      <Form
        form={baseForm}
        layout="vertical"
        requiredMark={false}
        onFinish={saveBaseUrl}
        style={{ marginBottom: 16 }}
      >
        <Flex gap="small" align="flex-start">
          <Form.Item
            name="baseUrl"
            label="Base URL"
            style={{ flex: 1, marginBottom: 0 }}
            extra="Used for every tracking image. The public URL is this value plus /media/…"
            rules={[
              {
                required: true,
                whitespace: true,
                message: "Base URL is required",
              },
              {
                validator: (_, value) => {
                  const raw = typeof value === "string" ? value.trim() : "";
                  if (!raw) {
                    return Promise.resolve();
                  }
                  try {
                    const url = new URL(raw);
                    if (url.protocol !== "http:" && url.protocol !== "https:") {
                      return Promise.reject(
                        new Error("Use http:// or https://"),
                      );
                    }
                  } catch {
                    return Promise.reject(new Error("Base URL is invalid"));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <Input autoComplete="off" placeholder="https://example.com" />
          </Form.Item>
          <Form.Item label=" " colon={false} style={{ marginBottom: 0 }}>
            <Button htmlType="submit" loading={savingBase}>
              Save
            </Button>
          </Form.Item>
        </Flex>
      </Form>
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
        <Form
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
                : "JPEG, PNG, GIF, or WebP. 5MB max."
            }
            rules={
              editing ? [] : [{ required: true, message: "Image is required" }]
            }
          >
            <ImageFile />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
