"use client";

import { Form, Input, Modal } from "antd";
import { normalizeIp } from "@/features/trackers/viewer";
import type { IpFormValues, IpManagementState } from "./useIpManagement";

export default function IpFormModal({ page }: { page: IpManagementState }) {
  const { editing, form } = page;
  return (
    <Modal
      title={editing ? "Edit IP address" : "Add IP address"}
      open={page.open}
      okText={editing ? "Save" : "Add"}
      confirmLoading={page.saving}
      onOk={() => form.submit()}
      onCancel={page.close}
      destroyOnHidden
    >
      <Form<IpFormValues>
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={page.saveIp}
      >
        <Form.Item
          name="ip"
          label="IP address"
          rules={[
            {
              required: true,
              whitespace: true,
              message: "IP address is required",
            },
            {
              validator(_, value) {
                if (!value || normalizeIp(String(value))) {
                  return Promise.resolve();
                }
                return Promise.reject(new Error("IP address is invalid"));
              },
            },
          ]}
        >
          <Input autoFocus autoComplete="off" placeholder="203.0.113.10" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
