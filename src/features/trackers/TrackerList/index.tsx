"use client";

import { Breadcrumb, Button, Flex } from "antd";
import TrackerFormModal from "./TrackerFormModal";
import TrackerTable from "./TrackerTable";
import { useTrackerList } from "./useTrackerList";

export default function TrackerList() {
  const trackers = useTrackerList();
  return (
    <>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Breadcrumb items={[{ title: "Trackers" }]} />
        <Button type="primary" onClick={trackers.openCreate}>
          Add tracker
        </Button>
      </Flex>
      <TrackerTable trackers={trackers} />
      <TrackerFormModal trackers={trackers} />
    </>
  );
}
