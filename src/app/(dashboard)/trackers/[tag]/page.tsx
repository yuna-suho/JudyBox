"use client";

import { Breadcrumb, Button, Flex, Popconfirm, Table, Typography } from "antd";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/services/api";
import { errorMessage } from "@/utils/error";
import { formatKst } from "@/utils/kst";
import { notifyError, notifySuccess } from "@/utils/toast";
import { useLiveTrackerHits } from "@/hooks/useLiveTrackerHits";
import type { HitPage, TrackerHitRow, TrackerRow } from "@/types";

const { Text } = Typography;

function textOrDash(value?: string) {
  return value ? value : "—";
}

function tagFromRoute(value: string) {
  try {
    return decodeURIComponent(value).normalize("NFC");
  } catch {
    return value.normalize("NFC");
  }
}

function formatSeen(value?: string) {
  return formatKst(value) || "—";
}

const logColumns = [
  {
    title: "Time",
    dataIndex: "seenAt",
    width: 210,
    render: (value: string) => formatSeen(value),
  },
  {
    title: "IP",
    dataIndex: "ip",
    width: 140,
    render: (value: string) => textOrDash(value),
  },
  {
    title: "Browser",
    dataIndex: "browser",
    width: 160,
    render: (value: string) => textOrDash(value),
  },
  {
    title: "OS",
    dataIndex: "os",
    width: 140,
    render: (value: string) => textOrDash(value),
  },
  {
    title: "Device",
    dataIndex: "device",
    width: 110,
    render: (value: string) => textOrDash(value),
  },
  {
    title: "Language",
    dataIndex: "language",
    width: 110,
    render: (value: string) => textOrDash(value),
  },
  {
    title: "Referer",
    dataIndex: "referer",
    render: (value: string) =>
      value ? (
        <Text ellipsis style={{ maxWidth: 360 }}>
          {value}
        </Text>
      ) : (
        "—"
      ),
  },
];

export default function TrackerLogsPage() {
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

  const columns = [
    ...logColumns,
    {
      title: "Actions",
      width: 110,
      fixed: "right" as const,
      render: (_: unknown, row: TrackerHitRow) => (
        <Popconfirm
          title="Delete this log?"
          okText="Delete"
          cancelText="Cancel"
          getPopupContainer={() => document.body}
          onConfirm={() =>
            removeLog(row).catch((error) => {
              notifyError(errorMessage(error, "Could not delete log"));
            })
          }
        >
          <Button size="small" danger>
            Delete
          </Button>
        </Popconfirm>
      ),
    },
  ];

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

  return (
    <>
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <Breadcrumb
          items={[
            { title: <Link href="/trackers">Trackers</Link> },
            { title: tag },
          ]}
        />
        {missing ? null : (
          <Popconfirm
            title="Delete all logs for this tracker?"
            okText="Delete"
            cancelText="Cancel"
            disabled={!trackerId || total === 0}
            onConfirm={() =>
              removeAllLogs().catch((error) => {
                notifyError(errorMessage(error, "Could not delete logs"));
              })
            }
          >
            <Button danger disabled={!trackerId || total === 0}>
              Delete all logs
            </Button>
          </Popconfirm>
        )}
      </Flex>
      {missing ? (
        <Text>Tracker not found</Text>
      ) : (
        <Table
          rowKey="_id"
          loading={loading}
          columns={columns}
          dataSource={hits}
          scroll={{ x: 1220 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: false,
            onChange: (nextPage) => {
              if (trackerId) {
                loadPage(trackerId, nextPage);
              }
            },
          }}
        />
      )}
    </>
  );
}
