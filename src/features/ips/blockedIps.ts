import { Types } from "mongoose";
import type { BlockedIpRow } from "@/types";
import { ownerName, ownsRecord, type AccessUser } from "@/lib/access";
import { asMongoError } from "@/lib/mongo";
import { asRecord, fail, readText } from "@/lib/result";
import BlockedIp, { type BlockedIpDocument } from "@/models/BlockedIp";
import { iso, normalizeIp } from "@/features/trackers/viewer";

function present(entry: BlockedIpDocument): BlockedIpRow {
  return {
    _id: String(entry._id),
    ip: entry.ip,
    ownerId: ownerId(entry.owner),
    ownerName: ownerName(entry.owner),
    createdAt: iso(entry.createdAt),
    updatedAt: iso(entry.updatedAt),
  };
}

function readInput(body: unknown) {
  const input = asRecord(body);
  const rawIp = readText(input.ip);
  if (!rawIp) {
    return fail(400, "IP address is required");
  }
  const ip = normalizeIp(rawIp);
  if (!ip) {
    return fail(400, "IP address is invalid");
  }
  return { ok: true as const, ip };
}

function writeError(error: unknown, fallback: string) {
  const mongoError = asMongoError(error);
  if (mongoError.code === 11000) {
    return fail(409, "This IP address is already registered");
  }
  if (mongoError.name === "CastError") {
    return fail(404, "IP address not found");
  }
  console.error(error);
  return fail(500, fallback);
}

async function ownedBlockedIp(id: string, user: AccessUser) {
  try {
    const entry = await BlockedIp.findById(id);
    if (!entry || !ownsRecord(entry.owner, user)) {
      return null;
    }
    return entry;
  } catch (error) {
    if (asMongoError(error).name === "CastError") {
      return null;
    }
    throw error;
  }
}

export async function listBlockedIps() {
  const entries = (await BlockedIp.find({})
    .populate("owner", "username")
    .sort({ createdAt: -1 })) as BlockedIpDocument[];
  return entries.map(present);
}

export async function rememberLoginIp(ip: string, user: AccessUser) {
  const normalized = normalizeIp(ip);
  if (!normalized) {
    return;
  }
  try {
    await BlockedIp.updateOne(
      { owner: user._id as Types.ObjectId, ip: normalized },
      {
        $setOnInsert: {
          ip: normalized,
          owner: user._id as Types.ObjectId,
        },
      },
      { upsert: true },
    );
  } catch (error) {
    if (asMongoError(error).code === 11000) {
      return;
    }
    console.error(error);
  }
}

export async function addBlockedIp(body: unknown, user: AccessUser) {
  const input = readInput(body);
  if (!input.ok) {
    return input;
  }
  try {
    const entry = await BlockedIp.create({
      ip: input.ip,
      owner: user._id as Types.ObjectId,
    });
    await entry.populate("owner", "username");
    return { ok: true as const, ip: present(entry) };
  } catch (error) {
    return writeError(error, "Could not add IP address");
  }
}

export async function updateBlockedIp(id: string, body: unknown, user: AccessUser) {
  const input = readInput(body);
  if (!input.ok) {
    return input;
  }
  try {
    const entry = await ownedBlockedIp(id, user);
    if (!entry) {
      return fail(404, "IP address not found");
    }
    entry.ip = input.ip;
    await entry.save();
    await entry.populate("owner", "username");
    return { ok: true as const, ip: present(entry) };
  } catch (error) {
    return writeError(error, "Could not update IP address");
  }
}

export async function deleteBlockedIp(id: string, user: AccessUser) {
  try {
    const entry = await ownedBlockedIp(id, user);
    if (!entry) {
      return fail(404, "IP address not found");
    }
    await entry.deleteOne();
    return { ok: true as const };
  } catch (error) {
    return writeError(error, "Could not delete IP address");
  }
}

function ownerRole(owner: unknown) {
  if (!owner || typeof owner !== "object" || !("role" in owner)) {
    return "";
  }
  return typeof owner.role === "string" ? owner.role : "";
}

function ownerId(owner: unknown) {
  if (!owner) {
    return "";
  }
  if (typeof owner === "object" && "_id" in owner) {
    return String(owner._id);
  }
  return String(owner);
}

export async function isBlockedIp(ip: string, trackerOwner: string) {
  const normalized = normalizeIp(ip);
  if (!normalized) {
    return false;
  }
  const entries = (await BlockedIp.find({ ip: normalized }).populate(
    "owner",
    "role",
  )) as BlockedIpDocument[];
  return entries.some(
    (entry) =>
      ownerRole(entry.owner) === "admin" ||
      (trackerOwner.length > 0 && ownerId(entry.owner) === trackerOwner),
  );
}
