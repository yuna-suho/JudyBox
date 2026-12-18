"use client";

import { useEffect, useRef } from "react";
import type { LiveTrackerHit } from "@/types";

export function useLiveTrackerHits(onHit: (hit: LiveTrackerHit) => void) {
  const onHitRef = useRef(onHit);
  onHitRef.current = onHit;

  useEffect(() => {
    const source = new EventSource("/api/trackers/live");
    source.onmessage = (event) => {
      try {
        onHitRef.current(JSON.parse(event.data) as LiveTrackerHit);
      } catch {
        // Ignore keep-alives and malformed events.
      }
    };
    return () => source.close();
  }, []);
}
