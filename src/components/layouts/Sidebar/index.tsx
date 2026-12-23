"use client";

import {
  ContactsOutlined,
  FileImageOutlined,
  GlobalOutlined,
  MailOutlined,
  SlackOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Layout, Menu } from "antd";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "@/hooks/useSession";
import css from "./index.module.css";

const { Sider } = Layout;

const items = [
  {
    key: "/users",
    icon: <TeamOutlined />,
    label: "User Management",
  },
  {
    key: "/trackers",
    icon: <FileImageOutlined />,
    label: "Tracker Management",
  },
  {
    key: "/ips",
    icon: <GlobalOutlined />,
    label: "IP Management",
  },
  {
    key: "email",
    icon: <MailOutlined />,
    label: "Email Management",
    children: [
      { key: "/email/accounts", label: "Accounts" },
      { key: "/email", label: "Mail" },
    ],
  },
  {
    key: "/contacts",
    icon: <ContactsOutlined />,
    label: "Address Book",
  },
  {
    key: "/slack",
    icon: <SlackOutlined />,
    label: "Slack Settings",
  },
];

function selectedKey(pathname: string) {
  if (pathname.startsWith("/email/accounts")) {
    return ["/email/accounts"];
  }
  if (pathname.startsWith("/email")) {
    return ["/email"];
  }
  const match = items.find(
    (item) => item.key !== "email" && pathname.startsWith(item.key),
  );
  return match ? [match.key] : [];
}

function visibleItems(role?: string) {
  if (role === "admin") {
    return items;
  }
  return items.filter(
    (item) =>
      item.key === "/trackers" ||
      item.key === "/ips" ||
      item.key === "email" ||
      item.key === "/contacts",
  );
}

export default function Sidebar() {
  const { user } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [openKeys, setOpenKeys] = useState<string[]>([]);

  useEffect(() => {
    if (pathname.startsWith("/email")) {
      setOpenKeys(["email"]);
    }
  }, [pathname]);

  return (
    <Sider width={256} theme="light" className={css.sider}>
      <Menu
        mode="inline"
        selectedKeys={selectedKey(pathname)}
        openKeys={openKeys}
        onOpenChange={setOpenKeys}
        onClick={({ key }) => {
          if (key.startsWith("/")) {
            router.push(key);
          }
        }}
        className={css.menu}
        items={visibleItems(user?.role)}
      />
    </Sider>
  );
}
