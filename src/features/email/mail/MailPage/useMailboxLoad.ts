"use client";

import { useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError } from "@/utils/toast";
import type { EmailAccount, InboxMailbox, InboxMessagePage } from "@/types";

type Set<T> = Dispatch<SetStateAction<T>>;

export function useMailboxLoad(state: {
  user: unknown;
  accountId: string;
  mailbox: string;
  page: number;
  list: InboxMessagePage | null;
  mailboxes: InboxMailbox[];
  setAccounts: Set<EmailAccount[]>;
  setAccountId: Set<string>;
  setMailboxes: Set<InboxMailbox[]>;
  setMailbox: Set<string>;
  setPage: Set<number>;
  setList: Set<InboxMessagePage | null>;
  setLoading: Set<boolean>;
  setMailLoading: Set<boolean>;
  setSelectedUids: Set<string[]>;
}) {
  const {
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
  } = state;
  const mailRequest = useRef(0);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await api<EmailAccount[]>("/api/email/accounts");
      setAccounts(rows);
      setAccountId((currentId) => {
        const requested =
          new URLSearchParams(window.location.search).get("account") || "";
        if (requested && rows.some((row) => row.id === requested)) {
          return requested;
        }
        return rows.some((row) => row.id === currentId)
          ? currentId
          : rows[0]?.id || "";
      });
    } catch (error) {
      notifyError(errorMessage(error, "Could not load email accounts"));
    } finally {
      setLoading(false);
    }
  }, [setAccounts, setAccountId, setLoading]);

  const loadMailboxes = useCallback(async (id: string) => {
    const rows = await api<InboxMailbox[]>(
      `/api/email/accounts/${id}/mailboxes`,
    );
    setMailboxes(rows);
    setMailbox((currentPath) =>
      rows.some((row) => row.path === currentPath)
        ? currentPath
        : rows.find((row) => row.kind === "inbox")?.path ||
          rows[0]?.path ||
          "INBOX",
    );
    return rows;
  }, [setMailboxes, setMailbox]);

  const loadMessages = useCallback(
    async (id: string, path: string, nextPage: number) => {
      const request = ++mailRequest.current;
      const query = new URLSearchParams({
        mailbox: path,
        page: String(nextPage),
      });
      const result = await api<InboxMessagePage>(
        `/api/email/accounts/${id}/messages?${query.toString()}`,
      );
      if (request !== mailRequest.current) {
        return;
      }
      setList(result);
      setPage(result.page);
    },
    [setList, setPage],
  );

  useEffect(() => {
    if (user) {
      loadAccounts();
    }
  }, [loadAccounts, user]);

  useEffect(() => {
    if (!accountId) {
      setMailboxes([]);
      setList(null);
      return;
    }
    let cancelled = false;
    async function load() {
      setMailLoading(true);
      try {
        const rows = await loadMailboxes(accountId);
        if (cancelled) {
          return;
        }
        const path =
          rows.find((row) => row.path === mailbox)?.path ||
          rows.find((row) => row.kind === "inbox")?.path ||
          rows[0]?.path ||
          "INBOX";
        await loadMessages(accountId, path, 1);
      } catch (error) {
        if (!cancelled) {
          notifyError(errorMessage(error, "Could not load mail"));
          setMailboxes([]);
          setList(null);
        }
      } finally {
        if (!cancelled) {
          setMailLoading(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [accountId, loadMailboxes, loadMessages, mailbox, setMailboxes, setList, setMailLoading]);

  useEffect(() => {
    if (!accountId || !mailbox || mailboxes.length === 0) {
      return;
    }
    loadMessages(accountId, mailbox, page).catch((error) => {
      notifyError(errorMessage(error, "Could not load messages"));
    });
  }, [accountId, mailbox, page, mailboxes.length, loadMessages]);

  useEffect(() => {
    const ids = new Set((list?.messages || []).map((row) => String(row.uid)));
    setSelectedUids((current) => {
      const next = current.filter((uid) => ids.has(uid));
      return next.length === current.length ? current : next;
    });
  }, [list, setSelectedUids]);

  const refresh = async () => {
    if (!accountId) {
      return;
    }
    setMailLoading(true);
    try {
      await loadMailboxes(accountId);
      await loadMessages(accountId, mailbox, page);
      setSelectedUids([]);
    } catch (error) {
      notifyError(errorMessage(error, "Could not refresh mail"));
    } finally {
      setMailLoading(false);
    }
  };

  const refreshMail = async () => {
    if (!accountId) {
      return;
    }
    await loadMailboxes(accountId);
    await loadMessages(accountId, mailbox, page);
    setSelectedUids([]);
  };

  return { loadMailboxes, loadMessages, refresh, refreshMail };
}
