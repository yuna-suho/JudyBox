import {
  AppstoreOutlined,
  FileImageOutlined,
  SettingOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Layout, Menu } from "antd";
import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { selectUser } from "../../features/auth/authSlice";
import css from "./index.module.css";

const { Sider } = Layout;

const baseItems = [
  {
    key: "2",
    icon: <AppstoreOutlined />,
    label: "Navigation Two",
    children: [
      { key: "21", label: "Option 1" },
      { key: "22", label: "Option 2" },
      {
        key: "23",
        label: "Submenu",
        children: [
          { key: "231", label: "Option 1" },
          { key: "232", label: "Option 2" },
          { key: "233", label: "Option 3" },
        ],
      },
      {
        key: "24",
        label: "Submenu 2",
        children: [
          { key: "241", label: "Option 1" },
          { key: "242", label: "Option 2" },
          { key: "243", label: "Option 3" },
        ],
      },
    ],
  },
  {
    key: "3",
    icon: <SettingOutlined />,
    label: "Navigation Three",
    children: [
      { key: "31", label: "Option 1" },
      { key: "32", label: "Option 2" },
      { key: "33", label: "Option 3" },
      { key: "34", label: "Option 4" },
    ],
  },
];

function getLevelKeys(menuItems) {
  const key = {};
  const walk = (list, level = 1) => {
    list.forEach((item) => {
      if (item.key) {
        key[item.key] = level;
      }
      if (item.children) {
        walk(item.children, level + 1);
      }
    });
  };
  walk(menuItems);
  return key;
}

export default function Sidebar() {
  const user = useSelector(selectUser);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [stateOpenKeys, setStateOpenKeys] = useState(["2", "23"]);
  const items = useMemo(() => {
    const management =
      user?.role === "admin"
        ? [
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
          ]
        : [];
    return [...management, ...baseItems];
  }, [user?.role]);
  const levelKeys = useMemo(() => getLevelKeys(items), [items]);

  const onOpenChange = (openKeys) => {
    const currentOpenKey = openKeys.find((key) => !stateOpenKeys.includes(key));
    if (currentOpenKey !== undefined) {
      const repeatIndex = openKeys
        .filter((key) => key !== currentOpenKey)
        .findIndex((key) => levelKeys[key] === levelKeys[currentOpenKey]);
      setStateOpenKeys(
        openKeys
          .filter((_, index) => index !== repeatIndex)
          .filter((key) => levelKeys[key] <= levelKeys[currentOpenKey]),
      );
    } else {
      setStateOpenKeys(openKeys);
    }
  };

  return (
    <Sider width={256} theme="light" className={css.sider}>
      <Menu
        mode="inline"
        selectedKeys={
          pathname.startsWith("/users")
            ? ["/users"]
            : pathname.startsWith("/trackers")
              ? ["/trackers"]
              : []
        }
        openKeys={stateOpenKeys}
        onOpenChange={onOpenChange}
        onClick={({ key }) => {
          if (key.startsWith("/")) {
            navigate(key);
          }
        }}
        className={css.menu}
        items={items}
      />
    </Sider>
  );
}
