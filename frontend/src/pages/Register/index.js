import { App as AntApp, Form } from 'antd';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../../app/api';
import { login } from '../../features/auth/authSlice';
import {
  AuthActions,
  AuthForm,
  AuthLink,
  AuthSubmit,
  PasswordField,
  UsernameField,
} from '../../components/AuthForm';
import AuthLayout from '../../layouts/AuthLayout';

function RegisterForm() {
  const { message } = AntApp.useApp();
  const dispatch = useDispatch();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const { data } = await api.post('/users/register', {
        username: values.username,
        password: values.password,
      });
      dispatch(login(data, true));
      message.success(data.message || 'Account created');
      navigate('/', { replace: true });
    } catch (error) {
      message.error(errorMessage(error, 'Could not create account'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthForm form={form} onFinish={onFinish}>
      <UsernameField />
      <PasswordField autoComplete="new-password" />
      <PasswordField
        name="confirm"
        placeholder="Confirm password"
        autoComplete="new-password"
        dependencies={['password']}
        rules={[
          { required: true, message: 'Please confirm your password' },
          ({ getFieldValue }) => ({
            validator(_, value) {
              if (!value || getFieldValue('password') === value) {
                return Promise.resolve();
              }
              return Promise.reject(new Error('Passwords do not match'));
            },
          }),
        ]}
      />
      <AuthSubmit loading={loading}>Create account</AuthSubmit>
      <AuthActions justify="center" below>
        <AuthLink onClick={() => navigate('/login')}>Already have an account</AuthLink>
      </AuthActions>
    </AuthForm>
  );
}

export default function Register() {
  return (
    <AuthLayout subtitle="Create your account">
      <RegisterForm />
    </AuthLayout>
  );
}
