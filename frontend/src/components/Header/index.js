import { Button, Flex, Layout, Tag, Typography } from 'antd';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { logout, selectUser } from '../../features/auth/authSlice';
import css from './index.module.css';

const { Header: LayoutHeader } = Layout;
const { Text } = Typography;

export default function Header() {
  const user = useSelector(selectUser);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const onLogout = () => {
    dispatch(logout());
    navigate('/login', { replace: true });
  };

  return (
    <LayoutHeader className={css.header}>
      <button type="button" className={css.brand} onClick={() => navigate('/')}>
        JudyBox
      </button>
      <Flex align="center" gap="middle">
        <Text className={css.username}>{user.username}</Text>
        <Tag color={user.role === 'admin' ? 'gold' : 'default'}>
          {user.role === 'admin' ? 'Admin' : 'User'}
        </Tag>
        <Button onClick={onLogout}>Log out</Button>
      </Flex>
    </LayoutHeader>
  );
}
