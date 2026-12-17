import { App as AntApp, Breadcrumb, Table, Typography } from "antd";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { errorMessage } from "../../app/api";

const { Text } = Typography;

function textOrDash(value) {
  return value ? value : "—";
}

function formatSeen(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return date.toLocaleString();
}

const columns = [
  {
    title: "Time",
    dataIndex: "seenAt",
    width: 180,
    render: (value) => formatSeen(value),
  },
  {
    title: "IP",
    dataIndex: "ip",
    width: 140,
    render: (value) => textOrDash(value),
  },
  {
    title: "Browser",
    dataIndex: "browser",
    width: 160,
    render: (value) => textOrDash(value),
  },
  {
    title: "OS",
    dataIndex: "os",
    width: 140,
    render: (value) => textOrDash(value),
  },
  {
    title: "Device",
    dataIndex: "device",
    width: 110,
    render: (value) => textOrDash(value),
  },
  {
    title: "Language",
    dataIndex: "language",
    width: 110,
    render: (value) => textOrDash(value),
  },
  {
    title: "Referer",
    dataIndex: "referer",
    render: (value) =>
      value ? (
        <Text ellipsis style={{ maxWidth: 360 }}>
          {value}
        </Text>
      ) : (
        "—"
      ),
  },
];

export default function TrackerLogs() {
  const { message } = AntApp.useApp();
  const messageRef = useRef(message);
  messageRef.current = message;
  const { tag = "" } = useParams();
  const [trackerId, setTrackerId] = useState(null);
  const [missing, setMissing] = useState(false);
  const [hits, setHits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);

  const loadPage = useCallback(async (id, nextPage) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/trackers/${id}/hits`, { params: { page: nextPage } });
      setHits(data.hits);
      setTotal(data.total);
      setPage(data.page);
      setPageSize(data.pageSize);
    } catch (error) {
      messageRef.current.error(errorMessage(error, "Could not load logs"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setMissing(false);
      setTrackerId(null);
      try {
        const { data } = await api.get("/trackers");
        if (cancelled) {
          return;
        }
        const tracker = data.find((row) => row.tag === tag);
        if (!tracker) {
          setMissing(true);
          setHits([]);
          setTotal(0);
          setLoading(false);
          return;
        }
        setTrackerId(tracker._id);
        const { data: logs } = await api.get(`/trackers/${tracker._id}/hits`, {
          params: { page: 1 },
        });
        if (cancelled) {
          return;
        }
        setHits(logs.hits);
        setTotal(logs.total);
        setPage(logs.page);
        setPageSize(logs.pageSize);
      } catch (error) {
        if (!cancelled) {
          messageRef.current.error(errorMessage(error, "Could not load logs"));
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

  return (
    <>
      <Breadcrumb
        style={{ marginBottom: 16 }}
        items={[
          { title: <Link to="/trackers">Trackers</Link> },
          { title: tag },
        ]}
      />
      {missing ? (
        <Text>Tracker not found</Text>
      ) : (
        <Table
          rowKey="_id"
          loading={loading}
          columns={columns}
          dataSource={hits}
          scroll={{ x: 1080 }}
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
