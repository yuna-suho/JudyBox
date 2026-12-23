"use client";

import { Input, Modal, Select } from "antd";
import { folderTitle } from "./helpers";
import type { MailPageState } from "./useMailPage";

export default function MailDialogs({ mail }: { mail: MailPageState }) {
  return (
    <>
      <Modal
        title="Move messages"
        open={mail.moveOpen}
        okText="Move"
        confirmLoading={mail.acting}
        onOk={() => {
          void mail.moveSelected();
        }}
        onCancel={() => mail.setMoveOpen(false)}
      >
        <Select
          style={{ width: "100%" }}
          placeholder="Choose a folder"
          value={mail.moveTarget || undefined}
          options={mail.mailboxes
            .filter((box) => box.path !== mail.mailbox)
            .map((box) => ({
              value: box.path,
              label: folderTitle(box),
            }))}
          onChange={mail.setMoveTarget}
        />
      </Modal>
      <Modal
        title={mail.folderMode === "create" ? "New folder" : "Rename folder"}
        open={mail.folderOpen}
        okText={mail.folderMode === "create" ? "Create" : "Rename"}
        confirmLoading={mail.acting}
        onOk={() => {
          void mail.saveFolder();
        }}
        onCancel={() => mail.setFolderOpen(false)}
      >
        <Input
          value={mail.folderName}
          autoFocus
          placeholder="Folder name"
          onChange={(event) => mail.setFolderName(event.target.value)}
          onPressEnter={() => {
            void mail.saveFolder();
          }}
        />
      </Modal>
    </>
  );
}
