"use client";

import { Breadcrumb, Button, Flex } from "antd";
import ContactFormModal from "./ContactFormModal";
import ContactsTable from "./ContactsTable";
import { useContactsPage } from "./useContactsPage";

export default function ContactsPage() {
  const page = useContactsPage();

  return (
    <>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Breadcrumb items={[{ title: "Address Book" }]} />
        <Button type="primary" onClick={page.openCreate}>
          Add contact
        </Button>
      </Flex>
      <ContactsTable page={page} />
      <ContactFormModal page={page} />
    </>
  );
}
