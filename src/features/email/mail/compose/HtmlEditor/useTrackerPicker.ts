"use client";

import { useRef, useState } from "react";
import { safeImageUrl, trackerIdFromMediaUrl } from "@/features/email/mail/compose/html";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError } from "@/utils/toast";
import type { TrackerRow } from "@/types";
import type { ImageTarget } from "./helpers";
import type { HtmlEditorState } from "./useHtmlEditor";

export function useTrackerPicker(editorState: HtmlEditorState) {
  const { editor, currentTarget } = editorState;
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [trackerTarget, setTrackerTarget] = useState<ImageTarget | null>(null);
  const [trackers, setTrackers] = useState<TrackerRow[]>([]);
  const [trackersLoading, setTrackersLoading] = useState(false);
  const [selectedTrackerId, setSelectedTrackerId] = useState<string | null>(null);
  const imageRequest = useRef(0);
  const afterPlace = useRef<(() => void) | null>(null);

  const existingTracker = (): ImageTarget | null => {
    if (!editor) {
      return null;
    }
    let found: ImageTarget | null = null;
    editor.state.doc.descendants((node, pos) => {
      if (found) {
        return false;
      }
      if (node.type.name !== "image") {
        return true;
      }
      const src = typeof node.attrs.src === "string" ? node.attrs.src : "";
      if (trackerIdFromMediaUrl(src)) {
        found = { from: pos, to: pos + node.nodeSize, selected: true };
        return false;
      }
      return true;
    });
    return found;
  };

  const openTracker = (onPlaced?: () => void) => {
    const target = existingTracker() || currentTarget();
    if (!editor || !target) {
      return;
    }
    afterPlace.current = onPlaced || null;
    const currentSrc = target.selected
      ? String(editor.state.doc.nodeAt(target.from)?.attrs.src || "")
      : "";
    setTrackerTarget(target);
    setSelectedTrackerId(null);
    setTrackers([]);
    setTrackerOpen(true);
    const requestId = imageRequest.current + 1;
    imageRequest.current = requestId;
    setTrackersLoading(true);
    void api<TrackerRow[]>("/api/trackers")
      .then((rows) => {
        if (imageRequest.current !== requestId) {
          return;
        }
        const withImages = rows.filter((row) => row.image);
        setTrackers(withImages);
        const currentId = trackerIdFromMediaUrl(currentSrc);
        setSelectedTrackerId(
          withImages.find((row) => row._id === currentId)?._id || null,
        );
      })
      .catch((error) => {
        if (imageRequest.current !== requestId) {
          return;
        }
        notifyError(errorMessage(error, "Could not load trackers"));
      })
      .finally(() => {
        if (imageRequest.current === requestId) {
          setTrackersLoading(false);
        }
      });
  };

  const placeTracker = (command: "insert" | "update" | "remove") => {
    if (!editor || !trackerTarget) {
      return;
    }
    const chain = editor.chain().focus();
    if (trackerTarget.selected) {
      chain.setNodeSelection(trackerTarget.from);
    } else {
      chain.setTextSelection({ from: trackerTarget.from, to: trackerTarget.to });
    }
    if (command === "remove") {
      chain.deleteSelection().run();
      afterPlace.current = null;
      setTrackerOpen(false);
      return;
    }
    const tracker = trackers.find((row) => row._id === selectedTrackerId);
    const src = tracker?.image ? safeImageUrl(tracker.image.url) : "";
    if (!tracker || !src) {
      return;
    }
    if (command === "update" || existingTracker()) {
      const existing = existingTracker();
      if (existing) {
        editor
          .chain()
          .focus()
          .setNodeSelection(existing.from)
          .updateAttributes("image", { src, alt: tracker.tag })
          .run();
      } else {
        chain.updateAttributes("image", { src, alt: tracker.tag }).run();
      }
    } else {
      chain.setImage({ src, alt: tracker.tag }).run();
    }
    const done = afterPlace.current;
    afterPlace.current = null;
    setTrackerOpen(false);
    done?.();
  };

  const closeTracker = () => {
    afterPlace.current = null;
    setTrackerOpen(false);
  };

  return {
    trackerOpen,
    setTrackerOpen,
    trackerTarget,
    trackers,
    trackersLoading,
    selectedTrackerId,
    setSelectedTrackerId,
    openTracker,
    closeTracker,
    placeTracker,
  };
}

export type TrackerPickerState = ReturnType<typeof useTrackerPicker>;
