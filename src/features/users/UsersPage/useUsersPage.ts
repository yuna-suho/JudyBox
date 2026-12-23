"use client";

import { Form } from "antd";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError, notifySuccess } from "@/utils/toast";
import { useSession } from "@/hooks/useSession";
import type { UserFormValues } from "@/features/users/UserFormModal";
import type { Account } from "@/types";

export function useUsersPage() {
  const { user, setUser } = useSession();
  const router = useRouter();
  const [form] = Form.useForm<UserFormValues>();
  const [createForm] = Form.useForm<UserFormValues>();
  const [users, setUsers] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Account | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user && user.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [user, router]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await api<Account[]>("/api/users"));
    } catch (error) {
      notifyError(errorMessage(error, "Could not load users"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      loadUsers();
    }
  }, [loadUsers, user?.role]);

  useEffect(() => {
    if (!editing) {
      return;
    }
    form.setFieldsValue({
      username: editing.username,
      email: editing.email,
      role: editing.role || "user",
    });
  }, [editing, form]);

  const openEdit = (account: Account) => {
    setEditing(account);
  };

  const closeEdit = () => {
    setEditing(null);
  };

  const saveUser = async (values: UserFormValues) => {
    if (!editing || !user) {
      return;
    }
    setSaving(true);
    try {
      await api(`/api/users/${editing._id}`, {
        method: "PUT",
        body: {
          username: values.username,
          email: values.email,
          role: values.role,
        },
      });
      if (String(editing._id) === String(user.id)) {
        setUser({
          id: user.id,
          username: values.username.trim(),
          email: values.email?.trim() || "",
          role: values.role || user.role,
        });
      }
      notifySuccess("User updated");
      closeEdit();
      await loadUsers();
    } catch (error) {
      notifyError(errorMessage(error, "Could not update user"));
    } finally {
      setSaving(false);
    }
  };

  const openCreate = () => {
    setCreating(true);
  };

  const closeCreate = () => {
    setCreating(false);
  };

  const createUser = async (values: UserFormValues) => {
    setSaving(true);
    try {
      await api("/api/users", {
        method: "POST",
        body: {
          username: values.username,
          email: values.email,
          password: values.password,
          role: values.role,
        },
      });
      notifySuccess("Account added");
      closeCreate();
      await loadUsers();
    } catch (error) {
      notifyError(errorMessage(error, "Could not add account"));
    } finally {
      setSaving(false);
    }
  };

  const deleteUser = async (account: Account) => {
    try {
      await api(`/api/users/${account._id}`, { method: "DELETE" });
      notifySuccess("User deleted");
      await loadUsers();
    } catch (error) {
      notifyError(errorMessage(error, "Could not delete user"));
    }
  };

  return {
    user,
    form,
    createForm,
    users,
    loading,
    editing,
    creating,
    saving,
    openEdit,
    closeEdit,
    saveUser,
    openCreate,
    closeCreate,
    createUser,
    deleteUser,
  };
}

export type UsersPageState = ReturnType<typeof useUsersPage>;
