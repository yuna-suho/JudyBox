import type { LiveTrackerHit } from "@/types";

export type PublishedTrackerHit = LiveTrackerHit & {
  ownerId: string;
};

type Listener = (hit: PublishedTrackerHit) => void;

type Hub = {
  listeners: Set<Listener>;
};

const globalForHits = globalThis as typeof globalThis & {
  __judyboxHits?: Hub;
};

function hub() {
  if (!globalForHits.__judyboxHits) {
    globalForHits.__judyboxHits = { listeners: new Set() };
  }
  return globalForHits.__judyboxHits;
}

export function publishTrackerHit(hit: PublishedTrackerHit) {
  for (const listener of hub().listeners) {
    try {
      listener(hit);
    } catch (error) {
      console.error(error);
      hub().listeners.delete(listener);
    }
  }
}

export function subscribeTrackerHits(listener: Listener) {
  const listeners = hub().listeners;
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
