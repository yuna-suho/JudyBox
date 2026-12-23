"use client";

import { Form, Input, Switch } from "antd";
import { formatHostPort, parseHostPort } from "@/utils/hostPort";
import { serverRule } from "./form";
import type { AccountsPageState } from "./useAccountsPage";
import css from "./index.module.css";

export function AccountToggles({ page }: { page: AccountsPageState }) {
  const { accountForm, editing } = page;
  return (
    <div className={css.toggles}>
      <div className={css.toggle}>
        <Form.Item name="useSmtp" valuePropName="checked" noStyle>
          <Switch disabled={Boolean(editing)} />
        </Form.Item>
        <span>SMTP</span>
      </div>
      <div className={css.toggle}>
        <Form.Item name="useImap" valuePropName="checked" noStyle>
          <Switch
            disabled={Boolean(editing && !editing.hasSmtp)}
            onChange={(checked) => {
              if (!checked || accountForm.getFieldValue("imapServer")) {
                return;
              }
              const smtp = parseHostPort(
                String(accountForm.getFieldValue("server") || ""),
              );
              if (!smtp) {
                return;
              }
              accountForm.setFieldValue(
                "imapServer",
                formatHostPort(smtp.host.replace(/^smtp\./, "imap."), 993),
              );
            }}
          />
        </Form.Item>
        <span>IMAP</span>
      </div>
    </div>
  );
}

export function SmtpFields({ imap }: { imap: boolean }) {
  return (
    <>
      <div className={css.row}>
        <Form.Item
          className={css.grow}
          name="server"
          label="SMTP"
          rules={[
            serverRule("smtp.example.com:587", "SMTP server is required"),
          ]}
        >
          <Input autoComplete="off" placeholder="smtp.example.com:587" />
        </Form.Item>
        <Form.Item
          className={css.ssl}
          name="secure"
          label="SSL"
          valuePropName="checked"
        >
          <Switch />
        </Form.Item>
      </div>
      {imap ? <ImapFields /> : null}
      <div className={css.row}>
        <Form.Item
          className={css.grow}
          name="fromName"
          label="From name"
          rules={[{ max: 120, message: "From name is too long" }]}
        >
          <Input autoComplete="off" placeholder="JudyBox" />
        </Form.Item>
        <Form.Item
          className={css.grow}
          name="fromEmail"
          label="From email"
          rules={[
            {
              required: true,
              whitespace: true,
              message: "From email is required",
            },
            { type: "email", message: "From email is invalid" },
          ]}
        >
          <Input autoComplete="off" placeholder="noreply@example.com" />
        </Form.Item>
      </div>
    </>
  );
}

export function ImapFields() {
  return (
    <div className={css.row}>
      <Form.Item
        className={css.grow}
        name="imapServer"
        label="IMAP"
        rules={[
          serverRule("imap.example.com:993", "IMAP server is required"),
        ]}
      >
        <Input autoComplete="off" placeholder="imap.example.com:993" />
      </Form.Item>
      <Form.Item
        className={css.ssl}
        name="imapSecure"
        label="SSL"
        valuePropName="checked"
      >
        <Switch />
      </Form.Item>
    </div>
  );
}

export function CredentialFields({ page }: { page: AccountsPageState }) {
  const { editing } = page;
  return (
    <div className={css.row}>
      <Form.Item
        className={css.grow}
        name="username"
        label="Username"
        rules={[
          {
            required: true,
            whitespace: true,
            message: "Username is required",
          },
        ]}
      >
        <Input autoComplete="off" placeholder="mail@example.com" />
      </Form.Item>
      <Form.Item
        className={css.grow}
        name="password"
        label="App password"
        rules={
          editing
            ? []
            : [{ required: true, message: "Password is required" }]
        }
      >
        <Input.Password
          autoComplete="new-password"
          placeholder={editing ? "Leave empty to keep" : ""}
        />
      </Form.Item>
    </div>
  );
}
