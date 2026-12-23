"use client";

import { Form } from "antd";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError, notifySuccess } from "@/utils/toast";
import { useSession } from "@/hooks/useSession";
import type { ContactRow } from "@/types";

export type ContactFormValues = {
  name: string;
  email: string;
};

export function useContactsPage() {
  const { user } = useSession();
  const router = useRouter();
  const [form] = Form.useForm<ContactFormValues>();
  const [rows, setRows] = useState<ContactRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ContactRow | null>(null);

  const loadContacts = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api<ContactRow[]>("/api/contacts"));
    } catch (error) {
      notifyError(errorMessage(error, "Could not load contacts"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadContacts();
    }
  }, [loadContacts, user]);

  useEffect(() => {
    if (!open) {
      return;
    }
    if (editing) {
      form.setFieldsValue({ name: editing.name, email: editing.email });
    } else {
      form.setFieldsValue({ name: "", email: "" });
    }
  }, [open, editing, form]);

  const close = () => {
    setOpen(false);
    setEditing(null);
  };

  const openCreate = () => {
    setEditing(null);
    setOpen(true);
  };

  const openEdit = (row: ContactRow) => {
    setEditing(row);
    setOpen(true);
  };

  const saveContact = async (values: ContactFormValues) => {
    setSaving(true);
    try {
      const body = { name: values.name.trim(), email: values.email.trim() };
      if (editing) {
        await api(`/api/contacts/${editing._id}`, { method: "PUT", body });
        notifySuccess("Contact updated");
      } else {
        await api("/api/contacts", { method: "POST", body });
        notifySuccess("Contact added");
      }
      close();
      await loadContacts();
    } catch (error) {
      notifyError(
        errorMessage(
          error,
          editing ? "Could not update contact" : "Could not add contact",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteContact = async (row: ContactRow) => {
    try {
      await api(`/api/contacts/${row._id}`, { method: "DELETE" });
      notifySuccess("Contact deleted");
      await loadContacts();
    } catch (error) {
      notifyError(errorMessage(error, "Could not delete contact"));
    }
  };

  const sendMail = (emails: string[]) => {
    if (emails.length === 0) {
      return;
    }
    router.push(`/email?to=${encodeURIComponent(emails.join(","))}`);
  };

  return {
    user,
    form,
    rows,
    loading,
    saving,
    open,
    editing,
    openCreate,
    openEdit,
    close,
    saveContact,
    deleteContact,
    sendMail,
  };
}

export type ContactsPageState = ReturnType<typeof useContactsPage>;
