"use client";

import { Button, Flex, Modal, Spin, Typography } from "antd";
import NextLink from "next/link";
import type { TrackerPickerState } from "./useTrackerPicker";
import css from "./index.module.css";

const { Text } = Typography;

export default function TrackerPicker({ picker }: { picker: TrackerPickerState }) {
  const {
    trackerOpen,
    setTrackerOpen,
    trackerTarget,
    trackers,
    trackersLoading,
    selectedTrackerId,
    setSelectedTrackerId,
    placeTracker,
  } = picker;
  return (
    <Modal
      title="Tracker image"
      open={trackerOpen}
      width={560}
      onCancel={() => setTrackerOpen(false)}
      destroyOnHidden
      footer={
        <Flex justify="space-between">
          {trackerTarget?.selected ? (
            <Button danger onClick={() => placeTracker("remove")}>
              Remove
            </Button>
          ) : (
            <span />
          )}
          <Flex gap="small">
            <Button onClick={() => setTrackerOpen(false)}>Cancel</Button>
            <Button
              type="primary"
              disabled={!selectedTrackerId}
              onClick={() =>
                placeTracker(trackerTarget?.selected ? "update" : "insert")
              }
            >
              {trackerTarget?.selected ? "Update" : "Insert"}
            </Button>
          </Flex>
        </Flex>
      }
    >
      {trackersLoading ? (
        <Flex justify="center" style={{ padding: 24 }}>
          <Spin />
        </Flex>
      ) : trackers.length === 0 ? (
        <Flex vertical gap={8} align="flex-start">
          <Text type="secondary">No tracker images yet.</Text>
          <NextLink href="/trackers" className={css.pickerLink}>
            Tracker Management
          </NextLink>
        </Flex>
      ) : (
        <div className={css.picker}>
          {trackers.map((row) => (
            <button
              key={row._id}
              type="button"
              className={
                row._id === selectedTrackerId
                  ? `${css.choice} ${css.choiceSelected}`
                  : css.choice
              }
              onClick={() => setSelectedTrackerId(row._id)}
            >
              {row.tag}
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
