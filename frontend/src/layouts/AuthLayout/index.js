import { Card, Flex, Typography } from 'antd';
import css from './index.module.css';

const { Title, Text } = Typography;

export default function AuthLayout({ subtitle, children }) {
  return (
    <Flex align="center" justify="center" className={css.page}>
      <Card className={css.card}>
        <Flex vertical className={css.header}>
          <Title level={3} className={css.title}>
            JudyBox
          </Title>
          <Text type="secondary">{subtitle}</Text>
        </Flex>
        {children}
      </Card>
    </Flex>
  );
}
