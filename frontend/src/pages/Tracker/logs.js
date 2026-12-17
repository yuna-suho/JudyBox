import { App as AntApp, Breadcrumb, Table, Typography } from "antd";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { errorMessage } from "../../app/api";
import useTrackerStream from "./stream";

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
  const trackerIdRef = useRef(null);
  const pageRef = useRef(1);
  const pageSizeRef = useRef(20);
  const catchingUp = useRef(true);
  const queuedHits = useRef([]);
  const loadGeneration = useRef(0);

  const applyHit = useCallback((event) => {
    if (event.trackerId !== trackerIdRef.current) {
      return;
    }
    setTotal(event.hitCount);
    if (pageRef.current !== 1) {
      return;
    }
    setHits((current) => {
      if (current.some((hit) => hit._id === event.hit?._id)) {
        return current;
      }
      return [event.hit, ...current].slice(0, pageSizeRef.current);
    });
  }, []);

  const flushHits = useCallback(() => {
    catchingUp.current = false;
    const events = queuedHits.current.splice(0);
    for (const event of events) {
      applyHit(event);
    }
  }, [applyHit]);

  const loadPage = useCallback(async (id, nextPage, options = {}) => {
    const silent = options.silent === true;
    const generation = ++loadGeneration.current;
    catchingUp.current = true;
    if (!silent) {
      setLoading(true);
    }
    try {
      const { data } = await api.get(`/trackers/${id}/hits`, {
        params: { page: nextPage },
      });
      if (generation !== loadGeneration.current) {
        return;
      }
      trackerIdRef.current = id;
      pageRef.current = data.page;
      pageSizeRef.current = data.pageSize;
      setHits(data.hits);
      setTotal(data.total);
      setPage(data.page);
      setPageSize(data.pageSize);
    } catch (error) {
      if (!silent && generation === loadGeneration.current) {
        messageRef.current.error(errorMessage(error, "Could not load logs"));
      }
    } finally {
      if (generation === loadGeneration.current) {
        flushHits();
        setLoading(false);
      }
    }
  }, [flushHits]);

  useEffect(() => {
    const generation = ++loadGeneration.current;
    let cancelled = false;
    catchingUp.current = true;
    trackerIdRef.current = null;

    async function load() {
      setLoading(true);
      setMissing(false);
      setTrackerId(null);
      try {
        const { data } = await api.get("/trackers");
        if (cancelled || generation !== loadGeneration.current) {
          return;
        }
        const tracker = data.find((row) => row.tag === tag);
        if (!tracker) {
          setMissing(true);
          setHits([]);
          setTotal(0);
          return;
        }
        setTrackerId(tracker._id);
        const { data: logs } = await api.get(`/trackers/${tracker._id}/hits`, {
          params: { page: 1 },
        });
        if (cancelled || generation !== loadGeneration.current) {
          return;
        }
        trackerIdRef.current = tracker._id;
        pageRef.current = logs.page;
        pageSizeRef.current = logs.pageSize;
        setHits(logs.hits);
        setTotal(logs.total);
        setPage(logs.page);
        setPageSize(logs.pageSize);
      } catch (error) {
        if (!cancelled && generation === loadGeneration.current) {
          messageRef.current.error(errorMessage(error, "Could not load logs"));
        }
      } finally {
        if (!cancelled && generation === loadGeneration.current) {
          flushHits();
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
      queuedHits.current = [];
    };
  }, [tag, flushHits]);

  useTrackerStream(
    (event) => {
      if (catchingUp.current) {
        queuedHits.current.push(event);
        return;
      }
      applyHit(event);
    },
    () => {
      const id = trackerIdRef.current;
      if (!id) {
        return;
      }
      loadPage(id, pageRef.current, { silent: true });
    },
  );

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
