import { UAParser } from "ua-parser-js";
import type { TrackerHitRow, Viewer } from "@/types";

export function iso(value?: Date) {
  return value ? value.toISOString() : "";
}

export function presentHit(hit: {
  _id: unknown;
  seenAt?: Date;
  ip?: string;
  userAgent?: string;
  browser?: string;
  os?: string;
  device?: string;
  language?: string;
  referer?: string;
}): TrackerHitRow {
  return {
    _id: String(hit._id),
    seenAt: iso(hit.seenAt),
    ip: clientIp(hit.ip || ""),
    userAgent: hit.userAgent || "",
    browser: hit.browser || "",
    os: hit.os || "",
    device: hit.device || "",
    language: hit.language || "",
    referer: hit.referer || "",
  };
}

function labeled(part?: { name?: string; version?: string }) {
  if (!part) {
    return "";
  }
  return [part.name, part.version].filter(Boolean).join(" ");
}

function firstLanguage(value: string | null) {
  if (typeof value !== "string") {
    return "";
  }
  return value.split(",")[0]?.split(";")[0]?.trim() || "";
}

function canonicalIpv4(value: string) {
  const parts = value.split(".");
  if (parts.length !== 4) {
    return "";
  }
  const numbers: string[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) {
      return "";
    }
    const number = Number(part);
    if (number > 255) {
      return "";
    }
    numbers.push(String(number));
  }
  return numbers.join(".");
}

function ipToken(part: string) {
  return part.trim().replace(/^\[|\]$/g, "").split("%")[0] || "";
}

function mappedIpv4(token: string) {
  const mapped = token.match(/^(?:::ffff:|0:0:0:0:0:ffff:)(.+)$/i);
  if (!mapped) {
    return "";
  }
  const embedded = canonicalIpv4(mapped[1]);
  if (embedded) {
    return embedded;
  }
  const hex = mapped[1].match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
  if (!hex) {
    return "";
  }
  const high = Number.parseInt(hex[1], 16);
  const low = Number.parseInt(hex[2], 16);
  return [high >> 8, high & 255, low >> 8, low & 255].join(".");
}

function canonicalIpv6(token: string) {
  if (!token.includes(":") || /[\s/]/.test(token)) {
    return "";
  }
  try {
    const host = new URL(`http://[${token}]/`).hostname;
    if (!host.startsWith("[") || !host.endsWith("]")) {
      return "";
    }
    const ipv6 = host.slice(1, -1).toLowerCase();
    return mappedIpv4(ipv6) || ipv6;
  } catch {
    return "";
  }
}

export function normalizeIp(value: string) {
  const token = ipToken(value);
  if (!token || token.includes(",")) {
    return "";
  }
  return canonicalIpv4(token) || mappedIpv4(token) || canonicalIpv6(token);
}

function ipv4Only(value: string) {
  for (const part of value.split(",")) {
    const token = ipToken(part);
    const plain = canonicalIpv4(token) || mappedIpv4(token);
    if (plain) {
      return plain;
    }
  }
  return "";
}

function clientIp(value: string) {
  const ipv4 = ipv4Only(value);
  if (ipv4) {
    return ipv4;
  }
  for (const part of value.split(",")) {
    const ipv6 = canonicalIpv6(ipToken(part));
    if (ipv6) {
      return ipv6;
    }
  }
  return "";
}

export function viewerFrom(request: Request): Viewer {
  const forwarded =
    request.headers.get("x-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    "";
  const userAgent = request.headers.get("user-agent") || "";
  const parsed = new UAParser(userAgent).getResult();
  return {
    ip: clientIp(forwarded),
    userAgent,
    browser: labeled(parsed.browser),
    os: labeled(parsed.os),
    device: parsed.device?.type || "desktop",
    language: firstLanguage(request.headers.get("accept-language")),
    referer: request.headers.get("referer") || "",
  };
}

export function requestOrigin(request: Request) {
  const configured = process.env.PUBLIC_BASE_URL;
  if (configured) {
    return configured.replace(/\/$/, "");
  }
  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = (forwardedHost || request.headers.get("host") || "")
    .split(",")[0]
    ?.trim();
  const proto = (request.headers.get("x-forwarded-proto") || "http")
    .split(",")[0]
    ?.trim();
  return `${proto}://${host}`;
}
