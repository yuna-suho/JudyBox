"use client";

import { FolderOutlined } from "@ant-design/icons";
import { Button, Empty, Flex, Popconfirm } from "antd";
import { folderTitle } from "./helpers";
import type { MailPageState } from "./useMailPage";
import css from "./index.module.css";

function FolderTools({ mail }: { mail: MailPageState }) {
  const { canManageImap, canManageLocal, currentFolder } = mail;
  if (!(canManageImap || (canManageLocal && currentFolder?.kind === "trash"))) {
    return null;
  }
  return (
    <Flex gap={4} wrap="wrap" className={css.folderTools}>
      {canManageImap ? (
        <>
          <Button
            size="small"
            icon={<FolderOutlined />}
            onClick={() => {
              mail.setFolderMode("create");
              mail.setFolderName("");
              mail.setFolderOpen(true);
            }}
          >
            New folder
          </Button>
          {currentFolder?.kind === "custom" ? (
            <>
              <Button
                size="small"
                onClick={() => {
                  mail.setFolderMode("rename");
                  mail.setFolderName(currentFolder.name);
                  mail.setFolderOpen(true);
                }}
              >
                Rename
              </Button>
              <Popconfirm
                title="Delete this folder?"
                okText="Delete"
                cancelText="Cancel"
                onConfirm={() => {
                  void mail.deleteFolder();
                }}
              >
                <Button size="small" danger>
                  Delete
                </Button>
              </Popconfirm>
            </>
          ) : null}
        </>
      ) : null}
      {currentFolder?.kind === "trash" ? (
        <Popconfirm
          title="Empty Trash?"
          okText="Empty"
          cancelText="Cancel"
          onConfirm={() => {
            void mail.emptyTrash();
          }}
        >
          <Button size="small" danger>
            Empty trash
          </Button>
        </Popconfirm>
      ) : null}
    </Flex>
  );
}

export default function FolderPanel({ mail }: { mail: MailPageState }) {
  return (
    <div className={css.folderColumn}>
      <FolderTools mail={mail} />
      <div className={css.folders}>
        {mail.mailboxes.length === 0 ? (
          <Empty description="No folders" />
        ) : (
          mail.mailboxes.map((box) => (
            <button
              key={box.path}
              type="button"
              className={`${css.folder} ${
                box.path === mail.mailbox ? css.folderActive : ""
              }`}
              style={{ paddingLeft: 10 + box.depth * 12 }}
              onClick={() => mail.selectFolder(box.path)}
            >
              <span className={css.folderName}>{folderTitle(box)}</span>
              {box.unseen > 0 ? (
                <span className={css.folderCount}>{box.unseen}</span>
              ) : null}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
