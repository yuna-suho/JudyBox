"use client";

import { Card, Typography } from "antd";
import { useSession } from "@/hooks/useSession";
import css from "./home.module.css";

const { Title, Text } = Typography;

export default function HomePage() {
  const { user } = useSession();
  if (!user) {
    return null;
  }
  return (
    <Card className={css.card}>
      <Title level={3} className={css.greeting}>
        Hello, {user.username}
      </Title>
      <Text type="secondary">You are signed in to JudyBox.</Text>
    </Card>
  );
}
