"use client";

import { ContactsOutlined } from "@ant-design/icons";
import { Button, Empty, Input, Modal, Table } from "antd";
import { useMemo, useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError } from "@/utils/toast";
import type { ContactRow } from "@/types";

function recipientParts(value: string) {
  return value
    .split(/[,;\n]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function mergeRecipients(current: string, emails: string[]) {
  const parts = recipientParts(current);
  const seen = new Set(parts.map((part) => part.toLowerCase()));
  for (const email of emails) {
    const key = email.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    parts.push(email);
  }
  return parts.join(", ");
}

export default function ContactPicker({
  value,
  onSelect,
}: {
  value?: string;
  onSelect: (to: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");

  const openPicker = async () => {
    setOpen(true);
    setSelected([]);
    setQuery("");
    setLoading(true);
    try {
      setContacts(await api<ContactRow[]>("/api/contacts"));
    } catch (error) {
      notifyError(errorMessage(error, "Could not load contacts"));
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return contacts;
    }
    return contacts.filter(
      (contact) =>
        contact.name.toLowerCase().includes(needle) ||
        contact.email.toLowerCase().includes(needle),
    );
  }, [contacts, query]);

  const apply = () => {
    const emails = contacts
      .filter((contact) => selected.includes(contact._id))
      .map((contact) => contact.email);
    onSelect(mergeRecipients(value || "", emails));
    setOpen(false);
  };

  return (
    <>
      <Button icon={<ContactsOutlined />} onClick={() => void openPicker()}>
        Address book
      </Button>
      <Modal
        title="Address book"
        open={open}
        okText="Add"
        okButtonProps={{ disabled: selected.length === 0 }}
        onOk={apply}
        onCancel={() => setOpen(false)}
        destroyOnHidden
      >
        <Input
          allowClear
          placeholder="Search contacts"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          style={{ marginBottom: 12 }}
        />
        <Table
          rowKey="_id"
          size="small"
          loading={loading}
          dataSource={filtered}
          pagination={{ pageSize: 8, hideOnSinglePage: true }}
          rowSelection={{
            selectedRowKeys: selected,
            onChange: (keys) => setSelected(keys.map(String)),
          }}
          onRow={(row) => ({
            onClick: () =>
              setSelected((current) =>
                current.includes(row._id)
                  ? current.filter((id) => id !== row._id)
                  : [...current, row._id],
              ),
            style: { cursor: "pointer" },
          })}
          locale={{ emptyText: <Empty description="No contacts" /> }}
          columns={[
            { title: "Name", dataIndex: "name" },
            { title: "Email", dataIndex: "email" },
          ]}
        />
      </Modal>
    </>
  );
}
