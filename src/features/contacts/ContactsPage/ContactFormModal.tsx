"use client";

import { Form, Input, Modal } from "antd";
import type { ContactFormValues, ContactsPageState } from "./useContactsPage";

export default function ContactFormModal({ page }: { page: ContactsPageState }) {
  return (
    <Modal
      title={page.editing ? "Edit contact" : "Add contact"}
      open={page.open}
      okText={page.editing ? "Save" : "Add"}
      confirmLoading={page.saving}
      onOk={() => page.form.submit()}
      onCancel={page.close}
      destroyOnHidden
    >
      <Form<ContactFormValues>
        form={page.form}
        layout="vertical"
        requiredMark={false}
        onFinish={page.saveContact}
      >
        <Form.Item
          name="name"
          label="Name"
          rules={[
            { required: true, whitespace: true, message: "Name is required" },
            { max: 120, message: "Name is too long" },
          ]}
        >
          <Input autoFocus autoComplete="off" placeholder="Name" />
        </Form.Item>
        <Form.Item
          name="email"
          label="Email"
          rules={[
            { required: true, whitespace: true, message: "Email is required" },
            { type: "email", message: "Email is invalid" },
          ]}
        >
          <Input autoComplete="off" placeholder="name@example.com" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
