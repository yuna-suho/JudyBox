"use client";

import { Form } from "antd";
import { useEffect, useRef, useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError, notifySuccess } from "@/utils/toast";
import { appendAttachments } from "./helpers";
import type { ComposeValues } from "./types";
import { useDraftSave, type ComposeRef } from "./useDraftSave";
import type { MailboxState } from "./useMailbox";

export function useCompose(box: MailboxState) {
  const {
    accountId,
    mailbox,
    page,
    current,
    canCompose,
    canDraft,
    loadMailboxes,
    loadMessages,
  } = box;
  const [composeForm] = Form.useForm<ComposeValues>();
  const [composeOpen, setComposeOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [draftId, setDraftId] = useState("");
  const composeRef = useRef<ComposeRef>({
    open: false,
    sending: false,
    draftId: "",
    smtpId: "",
    accountId: "",
  });
  const pendingCompose = useRef<{
    values: Partial<ComposeValues>;
    draftId: string;
  } | null>(null);

  useEffect(() => {
    composeRef.current = {
      open: composeOpen,
      sending,
      draftId,
      smtpId: current?.smtpId || "",
      accountId: current?.id || "",
    };
  }, [composeOpen, sending, draftId, current?.smtpId, current?.id]);

  const saveDraft = useDraftSave(composeForm, composeRef, setDraftId);

  const closeCompose = async () => {
    try {
      await saveDraft(false);
    } catch (error) {
      notifyError(errorMessage(error, "Could not save the draft"));
    }
    setComposeOpen(false);
    setDraftId("");
    composeForm.resetFields();
    if (accountId) {
      try {
        await loadMailboxes(accountId);
        await loadMessages(accountId, mailbox, page);
      } catch (error) {
        notifyError(errorMessage(error, "Could not refresh mail"));
      }
    }
  };

  const openCompose = (next?: Partial<ComposeValues>, nextDraftId = "") => {
    if (!canCompose && !(canDraft && nextDraftId)) {
      return;
    }
    pendingCompose.current = {
      values: next || {},
      draftId: nextDraftId,
    };
    setDraftId(nextDraftId);
    setComposeOpen(true);
  };

  useEffect(() => {
    if (!composeOpen || !pendingCompose.current || !current) {
      return;
    }
    const pending = pendingCompose.current;
    pendingCompose.current = null;
    composeForm.setFieldsValue({
      smtpId: current.smtpId || "",
      to: pending.values.to || "",
      subject: pending.values.subject || "",
      html: pending.values.html || "",
      attachments: pending.values.attachments || [],
    });
  }, [composeOpen, composeForm, current]);

  const requestedTo = useRef(false);
  useEffect(() => {
    if (requestedTo.current || !current || !canCompose) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const to = params.get("to")?.trim() || "";
    if (!to) {
      return;
    }
    requestedTo.current = true;
    params.delete("to");
    const next = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${next ? `?${next}` : ""}`,
    );
    pendingCompose.current = { values: { to }, draftId: "" };
    setDraftId("");
    setComposeOpen(true);
  }, [current, canCompose]);

  const send = async (values: ComposeValues) => {
    setSending(true);
    composeRef.current.sending = true;
    try {
      const body = new FormData();
      body.append("smtpId", values.smtpId);
      body.append("draftId", draftId);
      body.append("to", values.to.trim());
      body.append("subject", values.subject.trim());
      body.append("html", values.html);
      appendAttachments(body, values.attachments);
      await api("/api/email", { method: "POST", form: body });
      notifySuccess("Email sent");
      setComposeOpen(false);
      setDraftId("");
      composeForm.resetFields();
      if (accountId) {
        await loadMailboxes(accountId);
        await loadMessages(accountId, mailbox, page);
      }
    } catch (error) {
      notifyError(errorMessage(error, "Could not send the email"));
    } finally {
      setSending(false);
      composeRef.current.sending = false;
    }
  };

  return {
    composeForm,
    composeOpen,
    sending,
    draftId,
    closeCompose,
    openCompose,
    send,
  };
}

export type ComposeState = ReturnType<typeof useCompose>;
