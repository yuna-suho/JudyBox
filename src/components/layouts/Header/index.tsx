"use client";

import { Button, Flex, Layout, Tag } from "antd";
import { useRouter } from "next/navigation";
import { useSession } from "@/hooks/useSession";
import css from "./index.module.css";

const { Header: LayoutHeader } = Layout;

export default function Header() {
  const { user, logout } = useSession();
  const router = useRouter();

  const onLogout = async () => {
    await logout();
    router.replace("/login");
  };

  if (!user) {
    return null;
  }

  return (
    <LayoutHeader className={css.header}>
      <button type="button" className={css.brand} onClick={() => router.push("/dashboard")}>
        JudyBox
      </button>
      <Flex align="center" gap="middle">
        <span className={css.username}>{user.username}</span>
        <Tag color={user.role === "admin" ? "gold" : "default"}>
          {user.role === "admin" ? "Admin" : "User"}
        </Tag>
        <Button onClick={onLogout}>Log out</Button>
      </Flex>
    </LayoutHeader>
  );
}
