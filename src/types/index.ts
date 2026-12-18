export type UserRole = "admin" | "user";

export type PublicUser = {
  id: string;
  username: string;
  email: string;
  role: UserRole;
};

export type Account = {
  _id: string;
  username: string;
  email?: string;
  role: UserRole;
};

export type StoredImage = {
  storedName: string;
  originalName: string;
  mimeType: string;
  size: number;
};

export type TrackerImage = {
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
};

export type TrackerRow = {
  _id: string;
  tag: string;
  image: TrackerImage | null;
  hitCount: number;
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

export type SmtpRow = {
  _id: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  fromName: string;
  fromEmail: string;
  enabled: boolean;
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
