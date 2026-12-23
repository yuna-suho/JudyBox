"use client";

import {
  Button,
  Card,
  Form,
  Input,
  Spin,
  Switch,
  Typography,
} from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError, notifySuccess } from "@/utils/toast";
import { useSession } from "@/hooks/useSession";
import type { SlackConfig } from "@/types";

const { Title, Text } = Typography;

export default function SlackSettingsPage() {
  const { user } = useSession();
  const router = useRouter();
  const [form] = Form.useForm<SlackConfig>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [initial, setInitial] = useState<SlackConfig | null>(null);

  useEffect(() => {
    if (user && user.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [user, router]);

  useEffect(() => {
    if (user?.role !== "admin") {
      return;
    }
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const settings = await api<SlackConfig>("/api/slack");
        if (!cancelled) {
          setInitial(settings);
        }
      } catch (error) {
        if (!cancelled) {
          setInitial({ token: "", channelId: "", enabled: false });
          notifyError(errorMessage(error, "Could not load Slack settings"));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [user?.role]);

  const save = async (values: SlackConfig) => {
    setSaving(true);
    try {
      const saved = await api<SlackConfig>("/api/slack", {
        method: "PUT",
        body: {
          token: values.token.trim(),
          channelId: values.channelId.trim(),
          enabled: values.enabled === true,
        },
      });
      setInitial(saved);
      form.setFieldsValue(saved);
      notifySuccess("Slack settings saved");
    } catch (error) {
      notifyError(errorMessage(error, "Could not save Slack settings"));
    } finally {
      setSaving(false);
    }
  };

  if (!user || user.role !== "admin") {
    return null;
  }

  return (
    <>
      <Title level={3} style={{ marginTop: 0 }}>
        Slack Settings
      </Title>
      <Text type="secondary">
        Send each tracker request to Slack with its tag and visit details.
      </Text>
      {loading || !initial ? (
        <div style={{ marginTop: 24 }}>
          <Spin />
        </div>
      ) : (
        <Card style={{ width: "100%", maxWidth: 560, marginTop: 16 }}>
          <Form<SlackConfig>
            form={form}
            layout="vertical"
            requiredMark={false}
            initialValues={initial}
            onFinish={save}
          >
            <Form.Item name="enabled" label="Send to Slack">
              <Switch />
            </Form.Item>
            <Form.Item
              name="token"
              label="Token"
              rules={[
                { required: true, whitespace: true, message: "Token is required" },
                { max: 500, message: "Token is too long" },
              ]}
            >
              <Input.Password
                autoComplete="off"
                placeholder="xoxb-..."
              />
            </Form.Item>
            <Form.Item
              name="channelId"
              label="Channel ID"
              rules={[
                {
                  required: true,
                  whitespace: true,
                  message: "Channel ID is required",
                },
                { max: 80, message: "Channel ID is too long" },
              ]}
            >
              <Input autoComplete="off" placeholder="C0123456789" />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={saving}>
              Save
            </Button>
          </Form>
        </Card>
      )}
    </>
  );
}
