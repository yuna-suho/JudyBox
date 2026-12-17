import { Layout } from "antd";
import { Outlet } from "react-router-dom";
import Header from "../../components/Header";
import Sidebar from "../../components/Sidebar";
import css from "./index.module.css";

const { Content } = Layout;

export default function MainLayout() {
  return (
    <Layout className={css.page}>
      <Header />
      <Layout className={css.main}>
        <Sidebar />
        <Content className={css.content}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
