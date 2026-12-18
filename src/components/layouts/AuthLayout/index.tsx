"use client";

import { Card, Flex, Typography, BorderBeam } from "antd";
import type { ReactNode } from "react";
import css from "./index.module.css";

const { Title, Text } = Typography;

export default function AuthLayout({
  subtitle,
  children,
}: {
  subtitle: ReactNode;
  children: ReactNode;
}) {
  return (
    <Flex align="center" justify="center" className={css.page}>
      <BorderBeam
        count={2}
        lineWidth={2}
        color={[
          { color: "#7c3aed", percent: 0 },
          { color: "#06b6d4", percent: 57 },
          { color: "#67e8f9", percent: 100 },
        ]}
      >
        <Card className={css.card}>
          <Flex vertical className={css.header}>
            <Title level={3} className={css.title}>
              JudyBox
            </Title>
            <Text type="secondary">{subtitle}</Text>
          </Flex>
          {children}
        </Card>
      </BorderBeam>
    </Flex>
  );
}
