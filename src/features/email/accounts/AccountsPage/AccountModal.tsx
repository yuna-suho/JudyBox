"use client";

import { Form, Modal } from "antd";
import {
  AccountToggles,
  CredentialFields,
  ImapFields,
  SmtpFields,
} from "./AccountFields";
import { formValues, type AccountFormValues } from "./form";
import type { AccountsPageState } from "./useAccountsPage";
import css from "./index.module.css";

export default function AccountModal({ page }: { page: AccountsPageState }) {
  return (
    <Modal
      title={page.editing ? "Edit account" : "Add account"}
      open={page.accountOpen}
      okText={page.editing ? "Save" : "Add"}
      confirmLoading={page.saving}
      onOk={() => page.accountForm.submit()}
      onCancel={page.closeAccount}
      width={640}
    >
      <Form<AccountFormValues>
        form={page.accountForm}
        layout="vertical"
        requiredMark={false}
        initialValues={formValues(page.editing)}
        onFinish={page.saveAccount}
        className={css.form}
      >
        <AccountToggles page={page} />
        {page.useSmtp ? <SmtpFields imap={Boolean(page.useImap)} /> : null}
        {!page.useSmtp && page.useImap ? <ImapFields /> : null}
        <CredentialFields page={page} />
      </Form>
    </Modal>
  );
}
