"use client";

import {
  FileImageOutlined,
  MailOutlined,
  SendOutlined,
  SlackOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Layout, Menu } from "antd";
import { usePathname, useRouter } from "next/navigation";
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
    key: "/smtp",
    icon: <MailOutlined />,
    label: "SMTP Management",
  },
  {
    key: "/email",
    icon: <SendOutlined />,
    label: "Email",
  },
  {
    key: "/slack",
    icon: <SlackOutlined />,
    label: "Slack Settings",
  },
];

function selectedKey(pathname: string) {
  const match = items.find((item) => pathname.startsWith(item.key));
  return match ? [match.key] : [];
}

function visibleItems(role?: string) {
  if (role === "admin") {
    return items;
  }
  return items.filter(
    (item) =>
      item.key === "/trackers" || item.key === "/smtp" || item.key === "/email",
  );
}

export default function Sidebar() {
  const { user } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <Sider width={256} theme="light" className={css.sider}>
      <Menu
        mode="inline"
        selectedKeys={selectedKey(pathname)}
        onClick={({ key }) => router.push(key)}
        className={css.menu}
        items={visibleItems(user?.role)}
      />
    </Sider>
  );
}
