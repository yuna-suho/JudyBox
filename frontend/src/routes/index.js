import { useSelector } from "react-redux";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { selectUser } from "../features/auth/authSlice";
import MainLayout from "../layouts/MainLayout";
import Home from "../pages/Home";
import TrackerList from "../pages/Tracker";
import TrackerLogs from "../pages/Tracker/logs";
import Login from "../pages/Login";
import Register from "../pages/Register";
import UserList from "../pages/Users";

const publicPaths = ["/login", "/register"];

function AuthGate({ children }) {
  const user = useSelector(selectUser);
  const { pathname } = useLocation();
  const isPublic = publicPaths.includes(pathname);

  if (!user && !isPublic) {
    return <Navigate to="/login" replace />;
  }
  if (user && isPublic) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function AdminOnly({ children }) {
  const user = useSelector(selectUser);
  if (user?.role !== "admin") {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function AppRoutes() {
  return (
    <AuthGate>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Home />} />
          <Route
            path="users"
            element={
              <AdminOnly>
                <UserList />
              </AdminOnly>
            }
          />
          <Route path="trackers" element={<TrackerList />} />
          <Route path="trackers/:tag" element={<TrackerLogs />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthGate>
  );
}
