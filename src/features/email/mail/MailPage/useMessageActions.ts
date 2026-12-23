"use client";

import { useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError, notifySuccess } from "@/utils/toast";
import type { InboxMessage, InboxMessageRow } from "@/types";
import {
  addressEmail,
  forwardSubject,
  quoteMessage,
  replySubject,
  restoreAttachments,
} from "./helpers";
import type { ComposeState } from "./useCompose";
import type { MailboxState } from "./useMailbox";

export function useMessageActions(box: MailboxState, compose: ComposeState) {
  const {
    accountId,
    mailbox,
    setReading,
    setOpenMessage,
    message,
    setMessage,
    selectedUids,
    current,
    currentFolder,
    canCompose,
    canDraft,
    refreshMail,
  } = box;
  const { openCompose } = compose;
  const [acting, setActing] = useState(false);

  const openMail = async (row: InboxMessageRow) => {
    if (!accountId) {
      return;
    }
    setOpenMessage(true);
    setReading(true);
    setMessage(null);
    try {
      const query = new URLSearchParams({ mailbox });
      const next = await api<InboxMessage>(
        `/api/email/accounts/${accountId}/messages/${row.uid}?${query.toString()}`,
      );
      if (currentFolder?.kind === "drafts" && canDraft) {
        setOpenMessage(false);
        const files = await restoreAttachments(accountId, mailbox, row.uid, next);
        openCompose(
          {
            to: next.to,
            subject: next.subject,
            html: next.html || next.text,
            attachments: files,
          },
          String(row.uid),
        );
        return;
      }
      setMessage(next);
    } catch (error) {
      notifyError(errorMessage(error, "Could not open the message"));
      setOpenMessage(false);
    } finally {
      setReading(false);
    }
  };

  const runAction = async (work: () => Promise<void>, success: string) => {
    setActing(true);
    try {
      await work();
      notifySuccess(success);
      setOpenMessage(false);
      setMessage(null);
      await refreshMail();
    } catch (error) {
      notifyError(errorMessage(error, "Could not update the mailbox"));
    } finally {
      setActing(false);
    }
  };

  const selectedOrOpen = () => {
    if (selectedUids.length > 0) {
      return selectedUids;
    }
    return message ? [message.uid] : [];
  };

  const updateFlags = async (
    flags: { seen?: boolean; flagged?: boolean },
    uids = selectedOrOpen(),
  ) => {
    if (!accountId || uids.length === 0) {
      return;
    }
    await runAction(async () => {
      await api(`/api/email/accounts/${accountId}/messages`, {
        method: "PATCH",
        body: { mailbox, uids, ...flags },
      });
    }, "Messages updated");
  };

  const deleteSelected = async (uids = selectedOrOpen()) => {
    if (!accountId || uids.length === 0) {
      return;
    }
    await runAction(async () => {
      await api(`/api/email/accounts/${accountId}/messages`, {
        method: "DELETE",
        body: { mailbox, uids },
      });
    }, "Messages deleted");
  };

  const replyTo = (next: InboxMessage, all: boolean) => {
    if (!canCompose) {
      return;
    }
    const self = (current?.fromEmail || current?.username || "").toLowerCase();
    const recipients = [addressEmail(next.from)];
    if (all) {
      for (const part of `${next.to},${next.cc}`.split(/[,;]/)) {
        const email = addressEmail(part);
        if (email && email.toLowerCase() !== self && !recipients.includes(email)) {
          recipients.push(email);
        }
      }
    }
    setOpenMessage(false);
    openCompose({
      to: recipients.filter(Boolean).join(", "),
      subject: replySubject(next.subject),
      html: quoteMessage(next),
    });
  };

  const forwardMessage = async (next: InboxMessage) => {
    if (!canCompose) {
      return;
    }
    const files = await restoreAttachments(accountId, mailbox, next.uid, next);
    setOpenMessage(false);
    openCompose({
      to: "",
      subject: forwardSubject(next.subject),
      html: quoteMessage(next),
      attachments: files,
    });
  };

  return {
    acting,
    runAction,
    selectedOrOpen,
    openMail,
    updateFlags,
    deleteSelected,
    replyTo,
    forwardMessage,
  };
}

export type MessageActions = ReturnType<typeof useMessageActions>;
