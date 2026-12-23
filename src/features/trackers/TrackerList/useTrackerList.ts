"use client";

import { Form } from "antd";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError, notifySuccess } from "@/utils/toast";
import { useLiveTrackerHits } from "@/hooks/useLiveTrackerHits";
import { useSession } from "@/hooks/useSession";
import type { TrackerRow } from "@/types";

export type TrackerFormValues = {
  tag: string;
  file?: File | null;
};

export function useTrackerList() {
  const { user } = useSession();
  const router = useRouter();
  const [form] = Form.useForm<TrackerFormValues>();
  const [rows, setRows] = useState<TrackerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TrackerRow | null>(null);
  const seenHits = useRef(new Set<string>());

  const loadImages = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api<TrackerRow[]>("/api/trackers"));
    } catch (error) {
      notifyError(errorMessage(error, "Could not load trackers"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadImages();
  }, [loadImages]);

  useEffect(() => {
    if (!open) {
      return;
    }
    if (editing) {
      form.setFieldsValue({ tag: editing.tag, file: undefined });
    } else {
      form.resetFields();
    }
  }, [open, editing, form]);

  useLiveTrackerHits((hit) => {
    if (seenHits.current.has(hit._id)) {
      return;
    }
    seenHits.current.add(hit._id);
    setRows((current) =>
      current.map((row) =>
        row._id === hit.trackerId
          ? { ...row, hitCount: row.hitCount + 1 }
          : row,
      ),
    );
  });

  const close = () => {
    setOpen(false);
    setEditing(null);
  };

  const openCreate = () => {
    setEditing(null);
    setOpen(true);
  };

  const openEdit = (row: TrackerRow) => {
    setEditing(row);
    setOpen(true);
  };

  const saveImage = async (values: TrackerFormValues) => {
    const body = new FormData();
    body.append("tag", values.tag.trim());
    if (values.file) {
      body.append("image", values.file);
    }

    setSaving(true);
    try {
      if (editing) {
        await api(`/api/trackers/${editing._id}`, { method: "PUT", form: body });
        notifySuccess("Tracker updated");
      } else {
        await api("/api/trackers", { method: "POST", form: body });
        notifySuccess("Tracker added");
      }
      close();
      await loadImages();
    } catch (error) {
      notifyError(
        errorMessage(
          error,
          editing ? "Could not update tracker" : "Could not add tracker",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteImage = async (row: TrackerRow) => {
    try {
      await api(`/api/trackers/${row._id}`, { method: "DELETE" });
      notifySuccess("Tracker deleted");
      await loadImages();
    } catch (error) {
      notifyError(errorMessage(error, "Could not delete tracker"));
    }
  };

  return {
    user,
    router,
    form,
    rows,
    loading,
    saving,
    open,
    editing,
    close,
    openCreate,
    openEdit,
    saveImage,
    deleteImage,
  };
}

export type TrackerListState = ReturnType<typeof useTrackerList>;
