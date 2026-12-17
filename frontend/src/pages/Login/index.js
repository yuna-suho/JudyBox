import { App as AntApp, Checkbox, Form } from "antd";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import api, { errorMessage } from "../../app/api";
import { login } from "../../features/auth/authSlice";

import AuthLayout from "../../layouts/AuthLayout";
import {
  AuthActions,
  AuthForm,
  AuthLink,
  AuthSubmit,
  PasswordField,
  UsernameField,
} from "../../components/AuthForm";

function LoginForm() {
  const { message } = AntApp.useApp();
  const dispatch = useDispatch();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const { data } = await api.post("/users/login", {
        username: values.username,
        password: values.password,
      });
      dispatch(login(data, values.remember));
      message.success(data.message || "Login successful");
      navigate("/", { replace: true });
    } catch (error) {
      message.error(errorMessage(error, "Could not log in"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthForm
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
        <AuthLink onClick={() => navigate("/register")}>
          Create account
        </AuthLink>
      </AuthActions>
    </AuthForm>
  );
}

export default function Login() {
  return (
    <AuthLayout subtitle="Login to your account">
      <LoginForm />
    </AuthLayout>
  );
}
