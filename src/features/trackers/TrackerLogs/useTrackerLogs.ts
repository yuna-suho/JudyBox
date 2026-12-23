"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { notifyError, notifySuccess } from "@/utils/toast";
import { useLiveTrackerHits } from "@/hooks/useLiveTrackerHits";
import type { HitPage, TrackerHitRow, TrackerRow } from "@/types";

function tagFromRoute(value: string) {
  try {
    return decodeURIComponent(value).normalize("NFC");
  } catch {
    return value.normalize("NFC");
  }
}

export function useTrackerLogs() {
  const params = useParams<{ tag: string }>();
  const tag =
    typeof params.tag === "string" ? tagFromRoute(params.tag) : "";
  const [trackerId, setTrackerId] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [hits, setHits] = useState<TrackerHitRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const pageRef = useRef(page);
  const pageSizeRef = useRef(pageSize);
  const trackerIdRef = useRef(trackerId);
  const seenHits = useRef(new Set<string>());
  const pendingHits = useRef<TrackerHitRow[]>([]);
  pageRef.current = page;
  pageSizeRef.current = pageSize;
  trackerIdRef.current = trackerId;

  const applyServerPage = (data: HitPage) => {
    const serverIds = new Set(data.hits.map((hit) => hit._id));
    for (const hit of data.hits) {
      seenHits.current.add(hit._id);
    }
    const extras =
      data.page === 1
        ? pendingHits.current.filter((hit) => !serverIds.has(hit._id))
        : [];
    if (data.page === 1) {
      pendingHits.current = extras;
    }
    setPage(data.page);
    setPageSize(data.pageSize);
    setHits(
      data.page === 1
        ? [...extras, ...data.hits].slice(0, data.pageSize)
        : data.hits,
    );
    setTotal(data.total + extras.length);
  };

  const loadPage = async (id: string, nextPage: number) => {
    setLoading(true);
    try {
      applyServerPage(
        await api<HitPage>(`/api/trackers/${id}/hits?page=${nextPage}`),
      );
    } catch (error) {
      notifyError(errorMessage(error, "Could not load logs"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setMissing(false);
      trackerIdRef.current = null;
      seenHits.current = new Set();
      pendingHits.current = [];
      setTrackerId(null);
      try {
        const data = await api<TrackerRow[]>("/api/trackers");
        if (cancelled) {
          return;
        }
        const tracker = data.find(
          (row) => row.tag.normalize("NFC") === tag,
        );
        if (!tracker) {
          setMissing(true);
          setHits([]);
          setTotal(0);
          setLoading(false);
          return;
        }
        trackerIdRef.current = tracker._id;
        setTrackerId(tracker._id);
        const logs = await api<HitPage>(`/api/trackers/${tracker._id}/hits?page=1`);
        if (cancelled) {
          return;
        }
        applyServerPage(logs);
      } catch (error) {
        if (!cancelled) {
          notifyError(errorMessage(error, "Could not load logs"));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [tag]);

  const removeLog = async (row: TrackerHitRow) => {
    if (!trackerId) {
      return;
    }
    await api(`/api/trackers/${trackerId}/hits/${row._id}`, {
      method: "DELETE",
    });
    pendingHits.current = pendingHits.current.filter((hit) => hit._id !== row._id);
    const nextTotal = Math.max(0, total - 1);
    const lastPage = Math.max(1, Math.ceil(nextTotal / pageSize));
    await loadPage(trackerId, Math.min(page, lastPage));
    notifySuccess("Log deleted");
  };

  const removeAllLogs = async () => {
    if (!trackerId) {
      return;
    }
    await api(`/api/trackers/${trackerId}/hits`, { method: "DELETE" });
    pendingHits.current = [];
    setHits([]);
    setTotal(0);
    setPage(1);
    notifySuccess("Logs deleted");
  };

  useLiveTrackerHits((hit) => {
    if (!trackerIdRef.current || hit.trackerId !== trackerIdRef.current) {
      return;
    }
    if (seenHits.current.has(hit._id)) {
      return;
    }
    seenHits.current.add(hit._id);
    pendingHits.current = [
      hit,
      ...pendingHits.current.filter((row) => row._id !== hit._id),
    ];
    setTotal((count) => count + 1);
    if (pageRef.current !== 1) {
      return;
    }
    setHits((current) =>
      [hit, ...current.filter((row) => row._id !== hit._id)].slice(
        0,
        pageSizeRef.current,
      ),
    );
  });

  return {
    tag,
    trackerId,
    missing,
    hits,
    loading,
    page,
    pageSize,
    total,
    loadPage,
    removeLog,
    removeAllLogs,
  };
}

export type TrackerLogsState = ReturnType<typeof useTrackerLogs>;
