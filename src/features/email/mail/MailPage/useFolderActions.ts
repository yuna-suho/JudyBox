"use client";

import { useState } from "react";
import { api } from "@/services/api";
import type { MessageActions } from "./useMessageActions";
import type { MailboxState } from "./useMailbox";

export function useFolderActions(box: MailboxState, messages: MessageActions) {
  const { accountId, mailbox, setMailbox } = box;
  const { runAction, selectedOrOpen } = messages;
  const [moveOpen, setMoveOpen] = useState(false);
  const [moveTarget, setMoveTarget] = useState("");
  const [folderOpen, setFolderOpen] = useState(false);
  const [folderMode, setFolderMode] = useState<"create" | "rename">("create");
  const [folderName, setFolderName] = useState("");

  const moveSelected = async () => {
    const uids = selectedOrOpen();
    if (!accountId || uids.length === 0 || !moveTarget) {
      return;
    }
    await runAction(async () => {
      await api(`/api/email/accounts/${accountId}/messages`, {
        method: "POST",
        body: { mailbox, uids, destination: moveTarget },
      });
    }, "Messages moved");
    setMoveOpen(false);
  };

  const saveFolder = async () => {
    if (!accountId || !folderName.trim()) {
      return;
    }
    await runAction(async () => {
      if (folderMode === "create") {
        await api(`/api/email/accounts/${accountId}/mailboxes`, {
          method: "POST",
          body: { name: folderName.trim() },
        });
      } else {
        const result = await api<{ path?: string }>(
          `/api/email/accounts/${accountId}/mailboxes`,
          {
            method: "PATCH",
            body: { path: mailbox, name: folderName.trim() },
          },
        );
        if (result.path) {
          setMailbox(result.path);
        }
      }
    }, folderMode === "create" ? "Folder created" : "Folder renamed");
    setFolderOpen(false);
  };

  const deleteFolder = async () => {
    if (!accountId) {
      return;
    }
    await runAction(async () => {
      await api(`/api/email/accounts/${accountId}/mailboxes`, {
        method: "DELETE",
        body: { path: mailbox },
      });
      setMailbox("INBOX");
    }, "Folder deleted");
  };

  const emptyTrash = async () => {
    if (!accountId) {
      return;
    }
    await runAction(async () => {
      await api(`/api/email/accounts/${accountId}/mailboxes`, {
        method: "DELETE",
        body: { path: mailbox, empty: true },
      });
    }, "Trash emptied");
  };

  return {
    moveOpen,
    setMoveOpen,
    moveTarget,
    setMoveTarget,
    folderOpen,
    setFolderOpen,
    folderMode,
    setFolderMode,
    folderName,
    setFolderName,
    moveSelected,
    saveFolder,
    deleteFolder,
    emptyTrash,
  };
}
