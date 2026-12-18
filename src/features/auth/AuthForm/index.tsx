"use client";

import { LockOutlined, UserOutlined } from "@ant-design/icons";
import { Button, Flex, Form, Input, type FlexProps, type FormInstance, type FormRule } from "antd";
import type { ReactNode } from "react";
import css from "./index.module.css";

export function AuthForm<Values extends Record<string, unknown>>({
  form,
  initialValues,
  onFinish,
  children,
}: {
  form: FormInstance<Values>;
  initialValues?: Partial<Values>;
  onFinish: (values: Values) => void;
  children: ReactNode;
}) {
  return (
    <Form<Values>
      form={form}
      layout="vertical"
      size="large"
      requiredMark={false}
      initialValues={initialValues}
      onFinish={onFinish}
    >
      {children}
    </Form>
  );
}

export function UsernameField() {
  return (
    <Form.Item
      name="username"
      className={css.field}
      rules={[{ required: true, message: "Username is required" }]}
    >
      <Input
        prefix={<UserOutlined />}
        placeholder="Username"
        autoComplete="username"
        autoFocus
      />
    </Form.Item>
  );
}

export function PasswordField({
  name = "password",
  placeholder = "Password",
  autoComplete = "current-password",
  dependencies,
  rules = [{ required: true, message: "Password is required" }],
}: {
  name?: string;
  placeholder?: string;
  autoComplete?: string;
  dependencies?: string[];
  rules?: FormRule[];
}) {
  return (
    <Form.Item
      name={name}
      className={css.field}
      dependencies={dependencies}
      rules={rules}
    >
      <Input.Password
        prefix={<LockOutlined />}
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
    </Form.Item>
  );
}

export function AuthActions({
  justify = "space-between",
  below = false,
  children,
}: {
  justify?: FlexProps["justify"];
  below?: boolean;
  children: ReactNode;
}) {
  return (
    <Flex
      justify={justify}
      align="center"
      className={below ? css.below : css.actions}
    >
      {children}
    </Flex>
  );
}

export function AuthLink({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button type="link" className={css.link} onClick={onClick}>
      {children}
    </Button>
  );
}

export function AuthSubmit({
  children,
  loading,
}: {
  children: ReactNode;
  loading?: boolean;
}) {
  return (
    <Button type="primary" htmlType="submit" block loading={loading}>
      {children}
    </Button>
  );
}
