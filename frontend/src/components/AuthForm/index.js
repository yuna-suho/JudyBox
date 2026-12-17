import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { Button, Flex, Form, Input } from 'antd';
import css from './index.module.css';

export function AuthForm({ form, initialValues, onFinish, children }) {
  return (
    <Form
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
      rules={[{ required: true, message: 'Username is required' }]}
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
  name = 'password',
  placeholder = 'Password',
  autoComplete = 'current-password',
  dependencies,
  rules = [{ required: true, message: 'Password is required' }],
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

export function AuthActions({ justify = 'space-between', below = false, children }) {
  return (
    <Flex justify={justify} align="center" className={below ? css.below : css.actions}>
      {children}
    </Flex>
  );
}

export function AuthLink({ onClick, children }) {
  return (
    <Button type="link" className={css.link} onClick={onClick}>
      {children}
    </Button>
  );
}

export function AuthSubmit({ children, loading }) {
  return (
    <Button type="primary" htmlType="submit" block loading={loading}>
      {children}
    </Button>
  );
}
