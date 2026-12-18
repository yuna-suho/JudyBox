"use client";

import { App as AntApp, ConfigProvider } from "antd";
import type { ReactNode } from "react";
import { theme } from "@/components/ui/theme";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider theme={theme}>
      <AntApp>{children}</AntApp>
    </ConfigProvider>
  );
}
