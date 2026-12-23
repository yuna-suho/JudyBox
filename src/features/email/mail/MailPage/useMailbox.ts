"use client";

import { useState } from "react";
import type {
  EmailAccount,
  InboxMailbox,
  InboxMessage,
  InboxMessagePage,
} from "@/types";
import { useMailboxLoad } from "./useMailboxLoad";

export function useMailbox(user: unknown) {
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [accountId, setAccountId] = useState("");
  const [mailboxes, setMailboxes] = useState<InboxMailbox[]>([]);
  const [mailbox, setMailbox] = useState("INBOX");
  const [page, setPage] = useState(1);
  const [list, setList] = useState<InboxMessagePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [mailLoading, setMailLoading] = useState(false);
  const [reading, setReading] = useState(false);
  const [openMessage, setOpenMessage] = useState(false);
  const [message, setMessage] = useState<InboxMessage | null>(null);
  const [selectedUids, setSelectedUids] = useState<string[]>([]);

  const current = accounts.find((account) => account.id === accountId) || null;
  const currentFolder = mailboxes.find((box) => box.path === mailbox);
  const canCompose = Boolean(current?.hasSmtp && current.smtpEnabled && current.smtpId);
  const canManageImap = Boolean(current?.hasImap && current.imapEnabled);
  const canManageLocal = Boolean(current?.hasSmtp && !canManageImap);
  const canMove = canManageImap || canManageLocal;
  const canDraft = canCompose || canManageImap;
  const showRecipient =
    currentFolder?.kind === "sent" ||
    currentFolder?.kind === "drafts" ||
    (canManageLocal && currentFolder?.kind === "trash");

  const loaders = useMailboxLoad({
    user,
    accountId,
    mailbox,
    page,
    list,
    mailboxes,
    setAccounts,
    setAccountId,
    setMailboxes,
    setMailbox,
    setPage,
    setList,
    setLoading,
    setMailLoading,
    setSelectedUids,
  });

  const selectAccount = (value: string) => {
    setAccountId(value);
    setMailbox("INBOX");
    setPage(1);
    setSelectedUids([]);
    setOpenMessage(false);
    setMessage(null);
  };

  const selectFolder = (path: string) => {
    setMailbox(path);
    setPage(1);
    setSelectedUids([]);
  };

  const closeMessage = () => {
    setOpenMessage(false);
    setMessage(null);
  };

  return {
    accounts,
    accountId,
    mailboxes,
    mailbox,
    setMailbox,
    page,
    setPage,
    list,
    loading,
    mailLoading,
    reading,
    setReading,
    openMessage,
    setOpenMessage,
    message,
    setMessage,
    selectedUids,
    setSelectedUids,
    current,
    currentFolder,
    canCompose,
    canManageImap,
    canManageLocal,
    canMove,
    canDraft,
    showRecipient,
    ...loaders,
    selectAccount,
    selectFolder,
    closeMessage,
  };
}

export type MailboxState = ReturnType<typeof useMailbox>;
