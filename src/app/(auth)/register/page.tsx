"use client";

import { Form } from "antd";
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

type RegisterValues = {
  username: string;
  password: string;
  confirm?: string;
};

function RegisterForm() {
  const { setUser } = useSession();
  const [form] = Form.useForm<RegisterValues>();
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const onFinish = async (values: RegisterValues) => {
    setLoading(true);
    try {
      const data = await api<{ message?: string; user: PublicUser }>(
        "/api/register",
        {
          method: "POST",
          body: {
            username: values.username,
            password: values.password,
          },
        },
      );
      setUser(data.user);
      notifySuccess(data.message || "Account created");
      router.replace("/dashboard");
    } catch (error) {
      notifyError(errorMessage(error, "Could not create account"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthForm<RegisterValues> form={form} onFinish={onFinish}>
      <UsernameField />
      <PasswordField autoComplete="new-password" />
      <PasswordField
        name="confirm"
        placeholder="Confirm password"
        autoComplete="new-password"
        dependencies={["password"]}
        rules={[
          { required: true, message: "Please confirm your password" },
          ({ getFieldValue }) => ({
            validator(_, value) {
              if (!value || getFieldValue("password") === value) {
                return Promise.resolve();
              }
              return Promise.reject(new Error("Passwords do not match"));
            },
          }),
        ]}
      />
      <AuthSubmit loading={loading}>Create account</AuthSubmit>
      <AuthActions justify="center" below>
        <AuthLink onClick={() => router.push("/login")}>
          Already have an account
        </AuthLink>
      </AuthActions>
    </AuthForm>
  );
}

export default function RegisterPage() {
  return (
    <AuthLayout subtitle="Create your account">
      <RegisterForm />
    </AuthLayout>
  );
}
