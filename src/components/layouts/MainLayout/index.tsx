"use client";

import { Flex, Layout, Spin } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import Header from "@/components/layouts/Header";
import { useSession } from "@/hooks/useSession";
import Sidebar from "@/components/layouts/Sidebar";
import css from "./index.module.css";

const { Content } = Layout;

export default function MainLayout({ children }: { children: ReactNode }) {
  const { user, ready } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (ready && !user) {
      router.replace("/login");
    }
  }, [ready, user, router]);

  if (!ready || !user) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: "100vh" }}>
        <Spin />
      </Flex>
    );
  }

  return (
    <Layout className={css.page}>
      <Header />
      <Layout className={css.main}>
        <Sidebar />
        <Content className={css.content}>{children}</Content>
      </Layout>
    </Layout>
  );
}
