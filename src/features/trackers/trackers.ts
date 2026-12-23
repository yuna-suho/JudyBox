import { Types } from "mongoose";
import type { StoredImage, TrackerRow } from "@/types";
import { asMongoError } from "@/lib/mongo";
import { fail } from "@/lib/result";
import Tracker, { type TrackerDocument } from "@/models/Tracker";
import TrackerHit from "@/models/TrackerHit";
import { removeStored } from "@/lib/images";
import { ownerName, ownsRecord, type AccessUser } from "@/lib/access";
import { iso } from "./viewer";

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

async function hitCountMap() {
  const rows = await TrackerHit.aggregate<{ _id: unknown; count: number }>([
    { $group: { _id: "$tracker", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), row.count]));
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

export async function ownedTracker(id: string, user: AccessUser) {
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
