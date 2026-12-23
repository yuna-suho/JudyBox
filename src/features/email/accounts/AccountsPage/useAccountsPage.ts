"use client";

import { Form } from "antd";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError, notifySuccess } from "@/utils/toast";
import { useSession } from "@/hooks/useSession";
import type { EmailAccount } from "@/types";
import { accountBody, formValues, type AccountFormValues } from "./form";

export function useAccountsPage() {
  const { user } = useSession();
  const [accountForm] = Form.useForm<AccountFormValues>();
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [accountOpen, setAccountOpen] = useState(false);
  const [editing, setEditing] = useState<EmailAccount | null>(null);
  const [saving, setSaving] = useState(false);
  const useSmtp = Form.useWatch("useSmtp", accountForm);
  const useImap = Form.useWatch("useImap", accountForm);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await api<EmailAccount[]>("/api/email/accounts");
      setAccounts(rows);
    } catch (error) {
      notifyError(errorMessage(error, "Could not load email accounts"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadAccounts();
    }
  }, [loadAccounts, user]);

  useEffect(() => {
    if (!accountOpen) {
      return;
    }
    accountForm.setFieldsValue(formValues(editing));
  }, [accountOpen, editing, accountForm]);

  const saveAccount = async (values: AccountFormValues) => {
    const body = accountBody(values);
    if (!body) {
      return;
    }
    if (!values.useSmtp && !values.useImap) {
      notifyError("Add SMTP, IMAP, or both");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api(`/api/email/accounts/${editing.id}`, { method: "PUT", body });
        notifySuccess("Account updated");
      } else {
        await api("/api/email/accounts", { method: "POST", body });
        notifySuccess("Account added");
      }
      setAccountOpen(false);
      setEditing(null);
      await loadAccounts();
    } catch (error) {
      notifyError(
        errorMessage(
          error,
          editing ? "Could not update the account" : "Could not add the account",
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async (account: EmailAccount, enabled: boolean) => {
    try {
      await api(`/api/email/accounts/${account.id}`, {
        method: "PATCH",
        body: { enabled },
      });
      notifySuccess(enabled ? "Account enabled" : "Account disabled");
      await loadAccounts();
    } catch (error) {
      notifyError(errorMessage(error, "Could not update the account"));
    }
  };

  const deleteAccount = async (account: EmailAccount) => {
    try {
      await api(`/api/email/accounts/${account.id}`, { method: "DELETE" });
      notifySuccess("Account deleted");
      await loadAccounts();
    } catch (error) {
      notifyError(errorMessage(error, "Could not delete the account"));
    }
  };

  const openCreate = () => {
    setEditing(null);
    setAccountOpen(true);
  };

  const openEdit = (account: EmailAccount) => {
    setEditing(account);
    setAccountOpen(true);
  };

  const closeAccount = () => {
    setAccountOpen(false);
    setEditing(null);
  };

  return {
    user,
    accountForm,
    accounts,
    loading,
    accountOpen,
    editing,
    saving,
    useSmtp,
    useImap,
    saveAccount,
    toggleEnabled,
    deleteAccount,
    openCreate,
    openEdit,
    closeAccount,
  };
}

export type AccountsPageState = ReturnType<typeof useAccountsPage>;
