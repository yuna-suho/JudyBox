"use client";

import { Empty, Flex, Select, Tag } from "antd";
import Link from "next/link";
import { accountLabel } from "@/features/email/accounts/server/accountLabel";
import ComposeModal from "./ComposeModal";
import FolderPanel from "./FolderPanel";
import MailDialogs from "./MailDialogs";
import MailHeader from "./MailHeader";
import MessageDrawer from "./MessageDrawer";
import MessageList from "./MessageList";
import { useMailPage } from "./useMailPage";
import css from "./index.module.css";

export default function MailPage() {
  const mail = useMailPage();

  if (!mail.user) {
    return null;
  }

  return (
    <>
      <MailHeader mail={mail} />
      {mail.accounts.length === 0 && !mail.loading ? (
        <Empty
          description={
            <span>
              Add an email account in{" "}
              <Link href="/email/accounts">Accounts</Link> to send or read mail.
            </span>
          }
        />
      ) : (
        <>
          <Flex gap="middle" wrap="wrap" align="center">
            <Select
              style={{ minWidth: 280 }}
              value={mail.accountId || undefined}
              options={mail.accounts.map((account) => ({
                value: account.id,
                label: accountLabel(account),
              }))}
              onChange={mail.selectAccount}
            />
            {mail.current ? (
              <Flex gap={4} wrap="wrap" align="center">
                {mail.current.hasSmtp && mail.current.smtpEnabled ? (
                  <Tag color="green">SMTP</Tag>
                ) : null}
                {mail.current.hasImap && mail.current.imapEnabled ? (
                  <Tag color="blue">IMAP</Tag>
                ) : null}
              </Flex>
            ) : null}
          </Flex>
          <div className={css.layout}>
            <FolderPanel mail={mail} />
            <MessageList mail={mail} />
          </div>
        </>
      )}
      <MessageDrawer mail={mail} />
      <ComposeModal mail={mail} />
      <MailDialogs mail={mail} />
    </>
  );
}
