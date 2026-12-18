import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import type { StoredImage } from "@/types";

export const uploadDir = path.join(process.cwd(), "uploads");

const extensions: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
};

const maxBytes = 5 * 1024 * 1024;

type SaveImageResult = { error: string } | { image: StoredImage };

function nodeCode(error: unknown) {
  if (error && typeof error === "object" && "code" in error) {
    return String(error.code);
  }
  return undefined;
}

export async function removeStored(storedName?: string | null) {
  if (!storedName) {
    return;
  }
  try {
    await fs.unlink(path.join(uploadDir, path.basename(storedName)));
  } catch (error) {
    if (nodeCode(error) !== "ENOENT") {
      console.error(error);
    }
  }
}

const defaultImagePath = path.join(process.cwd(), "public", "tracker-default.png");

export async function defaultTrackerImage(): Promise<SaveImageResult> {
  try {
    const bytes = await fs.readFile(defaultImagePath);
    const storedName = `${crypto.randomUUID()}.png`;
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, storedName), bytes);
    return {
      image: {
        storedName,
        originalName: "default.png",
        mimeType: "image/png",
        size: bytes.length,
      },
    };
  } catch (error) {
    console.error(error);
    return { error: "Could not use the default image" };
  }
}

export async function saveImage(
  file: FormDataEntryValue | null,
): Promise<SaveImageResult> {
  if (!file || typeof file === "string" || !file.size) {
    return { error: "Image is required" };
  }
  const extension = extensions[file.type];
  if (!extension) {
    return { error: "Image type is invalid" };
  }
  if (file.size > maxBytes) {
    return { error: "Image must be 5MB or smaller" };
  }

  const storedName = `${crypto.randomUUID()}${extension}`;
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(
    path.join(uploadDir, storedName),
    Buffer.from(await file.arrayBuffer()),
  );
  return {
    image: {
      storedName,
      originalName: path.basename(file.name || "image"),
      mimeType: file.type,
      size: file.size,
    },
  };
}

type StoredTracker = {
  image?: { storedName?: string; mimeType?: string } | null;
} | null;

export function hasStoredImage(tracker: StoredTracker) {
  const storedName = tracker?.image?.storedName;
  return Boolean(storedName && path.basename(storedName) === storedName);
}

export async function readStoredImage(tracker: StoredTracker) {
  const storedName = tracker?.image?.storedName;
  const mimeType = tracker?.image?.mimeType;
  if (!storedName || path.basename(storedName) !== storedName || !mimeType) {
    return null;
  }
  try {
    const bytes = await fs.readFile(path.join(uploadDir, storedName));
    return { bytes, mimeType };
  } catch (error) {
    if (nodeCode(error) !== "ENOENT") {
      console.error(error);
    }
    return null;
  }
}
