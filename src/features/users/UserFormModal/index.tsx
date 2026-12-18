"use client";

import { Form, Input, Modal, Select, type FormInstance } from "antd";
import type { UserRole } from "@/types";

export type UserFormValues = {
  username: string;
  email?: string;
  role?: UserRole;
  password?: string;
  confirm?: string;
};

export default function UserFormModal({
  title,
  open,
  okText,
  confirmLoading,
  form,
  initialValues,
  onFinish,
  onCancel,
  password = false,
  role = false,
}: {
  title: string;
  open: boolean;
  okText: string;
  confirmLoading: boolean;
  form: FormInstance<UserFormValues>;
  initialValues?: Partial<UserFormValues>;
  onFinish: (values: UserFormValues) => void;
  onCancel: () => void;
  password?: boolean;
  role?: boolean;
}) {
  return (
    <Modal
      title={title}
      open={open}
      okText={okText}
      confirmLoading={confirmLoading}
      onOk={() => form.submit()}
      onCancel={onCancel}
      destroyOnHidden
    >
      <Form<UserFormValues>
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={initialValues}
        onFinish={onFinish}
      >
        <Form.Item
          name="username"
          rules={[
            {
              required: true,
              whitespace: true,
              message: "Username is required",
            },
          ]}
        >
          <Input autoFocus autoComplete="off" placeholder="Username" />
        </Form.Item>
        <Form.Item
          name="email"
          rules={[{ type: "email", message: "Email is invalid" }]}
        >
          <Input autoComplete="email" placeholder="Email" />
        </Form.Item>
        {role ? (
          <Form.Item
            name="role"
            rules={[{ required: true, message: "Role is required" }]}
          >
            <Select
              placeholder="Role"
              options={[
                { value: "user", label: "User" },
                { value: "admin", label: "Admin" },
              ]}
            />
          </Form.Item>
        ) : null}
        {password ? (
          <>
            <Form.Item
              name="password"
              rules={[{ required: true, message: "Password is required" }]}
            >
              <Input.Password
                autoComplete="new-password"
                placeholder="Password"
              />
            </Form.Item>
            <Form.Item
              name="confirm"
              dependencies={["password"]}
              rules={[
                { required: true, message: "Please confirm your password" },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("password") === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(
                      new Error("Passwords do not match"),
                    );
                  },
                }),
              ]}
            >
              <Input.Password
                autoComplete="new-password"
                placeholder="Confirm password"
              />
            </Form.Item>
          </>
        ) : null}
      </Form>
    </Modal>
  );
}
