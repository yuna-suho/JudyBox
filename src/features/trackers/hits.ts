import { Types } from "mongoose";
import type { Viewer } from "@/types";
import { asMongoError } from "@/lib/mongo";
import { fail } from "@/lib/result";
import TrackerHit from "@/models/TrackerHit";
import { notifyTrackerHit } from "@/features/slack";
import { isBlockedIp } from "@/features/ips";
import type { AccessUser } from "@/lib/access";
import { publishTrackerHit } from "./events";
import { ownedTracker } from "./trackers";
import { presentHit } from "./viewer";

const HIT_PAGE_SIZE = 20;

export async function recordHit(
  trackerId: Types.ObjectId | string,
  environment: Viewer,
  tag: string,
  ownerId: string,
) {
  try {
    if (await isBlockedIp(environment.ip, ownerId)) {
      return;
    }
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

function readPage(value: string | null) {
  const page = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(page) || page < 1) {
    return 1;
  }
  return page;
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
