import { useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { selectToken } from "../../features/auth/authSlice";

const RETRY_START_MS = 1000;
const RETRY_MAX_MS = 15000;

function framesFrom(buffer, onHit) {
  let rest = buffer;
  let splitAt = rest.indexOf("\n\n");
  while (splitAt !== -1) {
    const frame = rest.slice(0, splitAt);
    rest = rest.slice(splitAt + 2);
    const data = frame
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n");
    if (data) {
      try {
        onHit(JSON.parse(data));
      } catch {
        // Ignore a malformed frame and keep reading.
      }
    }
    splitAt = rest.indexOf("\n\n");
  }
  return rest;
}

export default function useTrackerStream(onHit, onReconnect) {
  const token = useSelector(selectToken);
  const onHitRef = useRef(onHit);
  const onReconnectRef = useRef(onReconnect);
  onHitRef.current = onHit;
  onReconnectRef.current = onReconnect;

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    const controller = new AbortController();
    let stopped = false;
    let opened = false;
    let delay = RETRY_START_MS;
    let retryTimer;

    async function connect() {
      if (stopped) {
        return;
      }
      try {
        const response = await fetch("/trackers/events", {
          headers: {
            Accept: "text/event-stream",
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });
        if (response.status === 401 || response.status === 403) {
          return;
        }
        if (!response.ok || !response.body) {
          throw new Error("Could not open tracker events");
        }
        if (opened) {
          onReconnectRef.current?.();
        }
        opened = true;
        delay = RETRY_START_MS;

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        while (!stopped) {
          const { value, done } = await reader.read();
          if (done) {
            break;
          }
          buffer += decoder.decode(value, { stream: true });
          buffer = framesFrom(buffer, (event) => {
            onHitRef.current?.(event);
          });
        }
      } catch (error) {
        if (stopped || error?.name === "AbortError") {
          return;
        }
      }

      if (stopped) {
        return;
      }
      const wait = delay;
      delay = Math.min(delay * 2, RETRY_MAX_MS);
      retryTimer = setTimeout(connect, wait);
    }

    connect();
    return () => {
      stopped = true;
      clearTimeout(retryTimer);
      controller.abort();
    };
  }, [token]);
}
