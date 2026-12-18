"use client";

import { Button, Flex, Result } from "antd";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Flex align="center" justify="center" style={{ minHeight: "100vh" }}>
      <Result
        status="error"
        title="Something went wrong"
        extra={
          <Button type="primary" onClick={reset}>
            Try again
          </Button>
        }
      />
    </Flex>
  );
}
