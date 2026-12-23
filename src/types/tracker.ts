export type StoredImage = {
  storedName: string;
  mimeType: string;
  size: number;
};

export type TrackerImage = {
  mimeType: string;
  size: number;
  url: string;
};

export type TrackerRow = {
  _id: string;
  tag: string;
  image: TrackerImage | null;
  hitCount: number;
  ownerName: string;
  createdAt: string;
  updatedAt: string;
};

export type TrackerHitRow = {
  _id: string;
  seenAt: string;
  ip: string;
  userAgent: string;
  browser: string;
  os: string;
  device: string;
  language: string;
  referer: string;
};

export type LiveTrackerHit = TrackerHitRow & {
  trackerId: string;
};

export type HitPage = {
  hits: TrackerHitRow[];
  page: number;
  pageSize: number;
  total: number;
};

export type SlackConfig = {
  token: string;
  channelId: string;
  enabled: boolean;
};

export type BlockedIpRow = {
  _id: string;
  ip: string;
  ownerId: string;
  ownerName: string;
  createdAt: string;
  updatedAt: string;
};

export type BlockedIpList = {
  ips: BlockedIpRow[];
  currentIp: string;
};

export type Viewer = {
  ip: string;
  userAgent: string;
  browser: string;
  os: string;
  device: string;
  language: string;
  referer: string;
};
