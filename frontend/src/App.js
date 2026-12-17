import { App as AntApp, ConfigProvider, Flex, Spin } from 'antd';
import { useEffect, useState } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import api from './app/api';
import store from './app/store';
import { logout, selectToken, updateSessionUser } from './features/auth/authSlice';
import AppRoutes from './routes';

const theme = {
  token: {
    borderRadius: 10,
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  },
};

function SessionGate({ children }) {
  const dispatch = useDispatch();
  const token = useSelector(selectToken);
  const [ready, setReady] = useState(!token);

  useEffect(() => {
    if (!token) {
      setReady(true);
      return undefined;
    }

    let cancelled = false;
    api
      .get('/users/me')
      .then(({ data }) => {
        if (!cancelled) {
          dispatch(updateSessionUser(data));
        }
      })
      .catch((error) => {
        if (!cancelled && error?.response?.status === 401) {
          dispatch(logout());
        }
      })
      .finally(() => {
        if (!cancelled) {
          setReady(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dispatch, token]);

  if (!ready) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: '100vh' }}>
        <Spin />
      </Flex>
    );
  }
  return children;
}

export default function App() {
  return (
    <ConfigProvider theme={theme}>
      <AntApp>
        <Provider store={store}>
          <BrowserRouter>
            <SessionGate>
              <AppRoutes />
            </SessionGate>
          </BrowserRouter>
        </Provider>
      </AntApp>
    </ConfigProvider>
  );
}
