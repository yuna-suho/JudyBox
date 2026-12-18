"use client";

import { Checkbox, Form } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AuthActions,
  AuthForm,
  AuthLink,
  AuthSubmit,
  PasswordField,
  UsernameField,
} from "@/features/auth/AuthForm";
import AuthLayout from "@/components/layouts/AuthLayout";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError, notifySuccess } from "@/utils/toast";
import { useSession } from "@/hooks/useSession";
import type { PublicUser } from "@/types";

type LoginValues = {
  username: string;
  password: string;
  remember?: boolean;
};

function LoginForm() {
  const { setUser } = useSession();
  const [form] = Form.useForm<LoginValues>();
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const onFinish = async (values: LoginValues) => {
    setLoading(true);
    try {
      const data = await api<{ message?: string; user: PublicUser }>("/api/login", {
        method: "POST",
        body: {
          username: values.username,
          password: values.password,
          remember: values.remember === true,
        },
      });
      setUser(data.user);
      notifySuccess(data.message || "Login successful");
      router.replace("/dashboard");
    } catch (error) {
      notifyError(errorMessage(error, "Could not log in"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthForm<LoginValues>
      form={form}
      initialValues={{ remember: true }}
      onFinish={onFinish}
    >
      <UsernameField />
      <PasswordField autoComplete="current-password" />
      <AuthActions justify="flex-start">
        <Form.Item name="remember" valuePropName="checked" noStyle>
          <Checkbox>Remember me</Checkbox>
        </Form.Item>
      </AuthActions>
      <AuthSubmit loading={loading}>Login</AuthSubmit>
      <AuthActions justify="center" below>
        <AuthLink onClick={() => router.push("/register")}>
          Create account
        </AuthLink>
      </AuthActions>
    </AuthForm>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout subtitle="Login to your account">
      <LoginForm />
    </AuthLayout>
  );
}
