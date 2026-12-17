import { Card, Typography } from "antd";
import { useSelector } from "react-redux";
import { selectUser } from "../../features/auth/authSlice";
import css from "./index.module.css";

const { Title, Text } = Typography;

export default function Home() {
  const user = useSelector(selectUser);
  return (
    <Card className={css.card}>
      <Title level={3} className={css.greeting}>
        Hello, {user.username}
      </Title>
      <Text type="secondary">You are signed in to JudyBox.</Text>
    </Card>
  );
}
