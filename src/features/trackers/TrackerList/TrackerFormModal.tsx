"use client";

import { Form, Input, Modal } from "antd";
import type { TrackerFormValues, TrackerListState } from "./useTrackerList";

function ImageFile({ onChange }: { onChange?: (file: File | null) => void }) {
  return (
    <input
      type="file"
      accept="image/jpeg,image/png,image/gif,image/webp"
      onChange={(event) => onChange?.(event.target.files?.[0] || null)}
    />
  );
}

export default function TrackerFormModal({ trackers }: { trackers: TrackerListState }) {
  const { editing, form } = trackers;
  return (
    <Modal
      title={editing ? "Edit tracker" : "Add tracker"}
      open={trackers.open}
      okText={editing ? "Save" : "Add"}
      confirmLoading={trackers.saving}
      onOk={() => form.submit()}
      onCancel={trackers.close}
      destroyOnHidden
    >
      <Form<TrackerFormValues>
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={trackers.saveImage}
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
              ? "Leave empty to keep the current image."
              : "JPEG, PNG, GIF, or WebP. 5MB max. Leave empty to use the default image."
          }
        >
          <ImageFile />
        </Form.Item>
      </Form>
    </Modal>
  );
}
