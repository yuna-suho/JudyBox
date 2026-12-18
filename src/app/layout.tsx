import { AntdRegistry } from "@ant-design/nextjs-registry";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import Providers from "@/components/common/Providers";
import { SessionProvider } from "@/store/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "JudyBox",
  description: "JudyBox",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AntdRegistry>
          <Providers>
            <SessionProvider>{children}</SessionProvider>
          </Providers>
        </AntdRegistry>
      </body>
    </html>
  );
}
