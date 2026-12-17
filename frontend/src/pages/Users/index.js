import {
  App as AntApp,
  Button,
  Flex,
  Form,
  Popconfirm,
  Table,
  Tag,
  Typography,
} from "antd";
import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import UserFormModal from "../../components/UserFormModal";
import api, { errorMessage } from "../../app/api";
import { selectUser, updateSessionUser } from "../../features/auth/authSlice";

const { Title } = Typography;

export default function UserList() {
  const { message } = AntApp.useApp();
  const currentUser = useSelector(selectUser);
  const dispatch = useDispatch();
  const [form] = Form.useForm();
  const [createForm] = Form.useForm();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/users");
      setUsers(data);
    } catch (error) {
      message.error(errorMessage(error, "Could not load users"));
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openEdit = (user) => {
    setEditing(user);
    form.setFieldsValue({
      username: user.username,
      email: user.email,
      role: user.role || "user",
    });
  };

  const closeEdit = () => {
    setEditing(null);
    form.resetFields();
  };

  const saveUser = async (values) => {
    setSaving(true);
    try {
      await api.put(`/users/${editing._id}`, {
        username: values.username,
        email: values.email,
        role: values.role,
      });
      if (String(editing._id) === String(currentUser.id)) {
        dispatch(
          updateSessionUser({
            id: currentUser.id,
            username: values.username.trim(),
            email: values.email?.trim() || "",
            role: values.role,
          }),
        );
      }
      message.success("User updated");
      closeEdit();
      await loadUsers();
    } catch (error) {
      message.error(errorMessage(error, "Could not update user"));
    } finally {
      setSaving(false);
    }
  };

  const openCreate = () => {
    createForm.setFieldsValue({ role: "user" });
    setCreating(true);
  };

  const closeCreate = () => {
    setCreating(false);
    createForm.resetFields();
  };

  const createUser = async (values) => {
    setSaving(true);
    try {
      await api.post("/users", {
        username: values.username,
        email: values.email,
        password: values.password,
        role: values.role,
      });
      message.success("Account added");
      closeCreate();
      await loadUsers();
    } catch (error) {
      message.error(errorMessage(error, "Could not add account"));
    } finally {
      setSaving(false);
    }
  };

  const deleteUser = async (user) => {
    try {
      await api.delete(`/users/${user._id}`);
      message.success("User deleted");
      await loadUsers();
    } catch (error) {
      message.error(errorMessage(error, "Could not delete user"));
    }
  };

  const columns = [
    {
      title: "Username",
      dataIndex: "username",
      render: (username, user) => (
        <Flex gap="small" align="center">
          {username}
          {String(user._id) === String(currentUser.id) ? <Tag>You</Tag> : null}
        </Flex>
      ),
    },
    {
      title: "Email",
      dataIndex: "email",
      render: (email) => email || "—",
    },
    {
      title: "Role",
      dataIndex: "role",
      width: 120,
      render: (role) =>
        role === "admin" ? <Tag color="blue">Admin</Tag> : <Tag>User</Tag>,
    },
    {
      title: "Actions",
      width: 180,
      render: (_, user) => {
        const isCurrent = String(user._id) === String(currentUser.id);
        return (
          <Flex gap="small">
            <Button size="small" onClick={() => openEdit(user)}>
              Edit
            </Button>
            <Popconfirm
              title="Delete this user?"
              okText="Delete"
              cancelText="Cancel"
              onConfirm={() => deleteUser(user)}
            >
              <Button size="small" danger disabled={isCurrent}>
                Delete
              </Button>
            </Popconfirm>
          </Flex>
        );
      },
    },
  ];

  return (
    <>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          Users
        </Title>
        <Button type="primary" onClick={openCreate}>
          Create User
        </Button>
      </Flex>
      <Table
        rowKey="_id"
        loading={loading}
        columns={columns}
        dataSource={users}
        pagination={false}
      />
      <UserFormModal
        title="Edit User"
        open={Boolean(editing)}
        okText="Save"
        confirmLoading={saving}
        form={form}
        onFinish={saveUser}
        onCancel={closeEdit}
        role
      />
      <UserFormModal
        title="Add User"
        open={creating}
        okText="Add"
        confirmLoading={saving}
        form={createForm}
        onFinish={createUser}
        onCancel={closeCreate}
        password
        role
      />
    </>
  );
}
