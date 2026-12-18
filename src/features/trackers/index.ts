import { UAParser } from "ua-parser-js";
import { Types } from "mongoose";
import type { StoredImage, TrackerHitRow, TrackerRow, Viewer } from "@/types";
import { asMongoError } from "@/lib/mongo";
import Tracker, { type TrackerDocument } from "@/models/Tracker";
import TrackerHit from "@/models/TrackerHit";
import { removeStored } from "@/lib/images";
import { notifyTrackerHit } from "@/features/slack";
import { ownerName, ownsRecord, type AccessUser } from "@/lib/access";
import { publishTrackerHit } from "./events";

const HIT_PAGE_SIZE = 20;

type Failure = { ok: false; status: number; message: string };

function fail(status: number, message: string): Failure {
  return { ok: false, status, message };
}

export function readTag(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function validateTag(tag: string) {
  if (!tag) {
    return "Tag is required";
  }
  if (tag.length > 80) {
    return "Tag is too long";
  }
  return "";
}

function iso(value?: Date) {
  return value ? value.toISOString() : "";
}

export function present(
  tracker: TrackerDocument,
  origin: string,
  hitCount = 0,
): TrackerRow {
  const image = tracker.image?.storedName
    ? {
        mimeType: tracker.image.mimeType,
        size: tracker.image.size,
        url: `${origin}/media/${String(tracker._id)}`,
      }
    : null;
  return {
    _id: String(tracker._id),
    tag: tracker.tag,
    image,
    hitCount,
    ownerName: ownerName(tracker.owner),
    createdAt: iso(tracker.createdAt),
    updatedAt: iso(tracker.updatedAt),
  };
}

function presentHit(hit: {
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
    ip: ipv4Only(hit.ip || ""),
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

function ipv4Only(value: string) {
  for (const part of value.split(",")) {
    const token = part.trim().replace(/^\[|\]$/g, "");
    const plain = canonicalIpv4(token);
    if (plain) {
      return plain;
    }
    const mapped = token.match(/^(?:::ffff:|0:0:0:0:0:ffff:)(.+)$/i);
    if (!mapped) {
      continue;
    }
    const embedded = canonicalIpv4(mapped[1]);
    if (embedded) {
      return embedded;
    }
  }
  return "";
}

export function viewerFrom(request: Request): Viewer {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  const userAgent = request.headers.get("user-agent") || "";
  const parsed = new UAParser(userAgent).getResult();
  return {
    ip: ipv4Only(forwarded),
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

export async function recordHit(
  trackerId: Types.ObjectId | string,
  environment: Viewer,
  tag: string,
  ownerId: string,
) {
  try {
    const created = await TrackerHit.create({
      tracker: trackerId,
      seenAt: new Date(),
      ...environment,
    });
    publishTrackerHit({
      trackerId: String(trackerId),
      ownerId,
      ...presentHit(created),
    });
    await notifyTrackerHit(tag, created);
  } catch (error) {
    console.error(error);
  }
}

async function hitCountMap() {
  const rows = await TrackerHit.aggregate<{ _id: unknown; count: number }>([
    { $group: { _id: "$tracker", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), row.count]));
}

function readPage(value: string | null) {
  const page = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(page) || page < 1) {
    return 1;
  }
  return page;
}

async function ownedTracker(id: string, user: AccessUser) {
  const tracker = await findTracker(id);
  if (!tracker || !ownsRecord(tracker.owner, user)) {
    return null;
  }
  return tracker;
}

export async function listTrackers(origin: string, user: AccessUser) {
  const filter =
    user.role === "admin" ? {} : { owner: user._id as Types.ObjectId };
  const trackers = (await Tracker.find(filter)
    .populate("owner", "username")
    .sort({ createdAt: -1 })) as TrackerDocument[];
  const counts = await hitCountMap();
  return trackers.map((tracker) =>
    present(tracker, origin, counts.get(String(tracker._id)) || 0),
  );
}

export async function createTracker(
  tag: string,
  image: StoredImage,
  origin: string,
  ownerId: string,
) {
  try {
    const tracker = await Tracker.create({ tag, image, owner: ownerId });
    await tracker.populate("owner", "username");
    return {
      ok: true as const,
      status: 201,
      tracker: present(tracker, origin, 0),
    };
  } catch (error) {
    await removeStored(image?.storedName);
    const mongoError = asMongoError(error);
    if (mongoError.code === 11000) {
      return fail(409, "Tag already exists");
    }
    console.error(error);
    return fail(500, "Could not add image");
  }
}

export async function updateTracker(
  id: string,
  tag: string,
  image: StoredImage | null,
  origin: string,
  user: AccessUser,
) {
  try {
    const tracker = await ownedTracker(id, user);
    if (!tracker) {
      await removeStored(image?.storedName);
      return fail(404, "Image not found");
    }

    const previous = tracker.image?.storedName;
    tracker.tag = tag;
    if (image) {
      tracker.image = image;
    } else if (!previous) {
      return fail(400, "Image is required");
    }
    await tracker.save();
    await tracker.populate("owner", "username");
    if (image && previous && previous !== image.storedName) {
      await removeStored(previous);
    }
    const hitCount = await TrackerHit.countDocuments({ tracker: tracker._id });
    return { ok: true as const, tracker: present(tracker, origin, hitCount) };
  } catch (error) {
    await removeStored(image?.storedName);
    const mongoError = asMongoError(error);
    if (mongoError.code === 11000) {
      return fail(409, "Tag already exists");
    }
    if (mongoError.name === "CastError") {
      return fail(404, "Image not found");
    }
    console.error(error);
    return fail(500, "Could not update image");
  }
}

export async function deleteTracker(id: string, user: AccessUser) {
  try {
    const tracker = await ownedTracker(id, user);
    if (!tracker) {
      return fail(404, "Image not found");
    }
    const storedName = tracker.image?.storedName;
    await TrackerHit.deleteMany({ tracker: tracker._id });
    await tracker.deleteOne();
    await removeStored(storedName);
    return { ok: true as const };
  } catch (error) {
    const mongoError = asMongoError(error);
    if (mongoError.name === "CastError") {
      return fail(404, "Image not found");
    }
    console.error(error);
    return fail(500, "Could not delete image");
  }
}

export async function deleteHit(
  trackerId: string,
  hitId: string,
  user: AccessUser,
) {
  try {
    const tracker = await ownedTracker(trackerId, user);
    if (!tracker) {
      return fail(404, "Image not found");
    }
    const deleted = await TrackerHit.findOneAndDelete({
      _id: hitId,
      tracker: tracker._id,
    });
    if (!deleted) {
      return fail(404, "Log not found");
    }
    return { ok: true as const };
  } catch (error) {
    const mongoError = asMongoError(error);
    if (mongoError.name === "CastError") {
      return fail(404, "Log not found");
    }
    console.error(error);
    return fail(500, "Could not delete log");
  }
}

export async function deleteHits(trackerId: string, user: AccessUser) {
  try {
    const tracker = await ownedTracker(trackerId, user);
    if (!tracker) {
      return fail(404, "Image not found");
    }
    await TrackerHit.deleteMany({ tracker: tracker._id });
    return { ok: true as const };
  } catch (error) {
    console.error(error);
    return fail(500, "Could not delete logs");
  }
}

export async function listHits(
  id: string,
  pageValue: string | null,
  user: AccessUser,
) {
  try {
    const tracker = await ownedTracker(id, user);
    if (!tracker) {
      return fail(404, "Image not found");
    }
    const page = readPage(pageValue);
    const filter = { tracker: tracker._id };
    const [total, hits] = await Promise.all([
      TrackerHit.countDocuments(filter),
      TrackerHit.find(filter)
        .sort({ seenAt: -1, _id: -1 })
        .skip((page - 1) * HIT_PAGE_SIZE)
        .limit(HIT_PAGE_SIZE),
    ]);
    return {
      ok: true as const,
      hits: hits.map(presentHit),
      page,
      pageSize: HIT_PAGE_SIZE,
      total,
    };
  } catch (error) {
    const mongoError = asMongoError(error);
    if (mongoError.name === "CastError") {
      return fail(404, "Image not found");
    }
    console.error(error);
    return fail(500, "Could not load environment");
  }
}

export async function findTracker(id: string) {
  try {
    return await Tracker.findById(id);
  } catch (error) {
    if (asMongoError(error).name === "CastError") {
      return null;
    }
    throw error;
  }
}
