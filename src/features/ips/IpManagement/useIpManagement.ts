"use client";

import { Form } from "antd";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError, notifySuccess } from "@/utils/toast";
import { useSession } from "@/hooks/useSession";
import type { BlockedIpList, BlockedIpRow } from "@/types";

export type IpFormValues = {
  ip: string;
};

export function useIpManagement() {
  const { user } = useSession();
  const [form] = Form.useForm<IpFormValues>();
  const [rows, setRows] = useState<BlockedIpRow[]>([]);
  const [currentIp, setCurrentIp] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<BlockedIpRow | null>(null);
  const [presetIp, setPresetIp] = useState("");

  const loadIps = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<BlockedIpList>("/api/ips");
      setRows(data.ips);
      setCurrentIp(data.currentIp);
    } catch (error) {
      notifyError(errorMessage(error, "Could not load IP addresses"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIps();
  }, [loadIps]);

  useEffect(() => {
    if (!open) {
      return;
    }
    if (editing) {
      form.setFieldsValue({ ip: editing.ip });
    } else {
      form.setFieldsValue({ ip: presetIp });
    }
  }, [open, editing, presetIp, form]);

  const close = () => {
    setOpen(false);
    setEditing(null);
    setPresetIp("");
  };

  const openCreate = (ip = "") => {
    setEditing(null);
    setPresetIp(ip);
    setOpen(true);
  };

  const openEdit = (row: BlockedIpRow) => {
    setEditing(row);
    setOpen(true);
  };

  const saveIp = async (values: IpFormValues) => {
    setSaving(true);
    try {
      const body = { ip: values.ip.trim() };
      if (editing) {
        await api(`/api/ips/${editing._id}`, { method: "PUT", body });
        notifySuccess("IP address updated");
      } else {
        await api("/api/ips", { method: "POST", body });
        notifySuccess("IP address added");
      }
      close();
      await loadIps();
    } catch (error) {
      notifyError(
        errorMessage(
          error,
          editing ? "Could not update IP address" : "Could not add IP address",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteIp = async (row: BlockedIpRow) => {
    try {
      await api(`/api/ips/${row._id}`, { method: "DELETE" });
      notifySuccess("IP address deleted");
      await loadIps();
    } catch (error) {
      notifyError(errorMessage(error, "Could not delete IP address"));
    }
  };

  return {
    user,
    form,
    rows,
    currentIp,
    loading,
    saving,
    open,
    editing,
    openCreate,
    openEdit,
    close,
    saveIp,
    deleteIp,
  };
}

export type IpManagementState = ReturnType<typeof useIpManagement>;
