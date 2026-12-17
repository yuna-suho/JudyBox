const path = require("path");
const { UAParser } = require("ua-parser-js");
const Tracker = require("../models/Tracker");
const TrackerHit = require("../models/TrackerHit");
const Setting = require("../models/Setting");
const { uploadDir, removeStored, imageFromFile } = require("../lib/imageFiles");
const { publish, subscribe } = require("../lib/trackerEvents");

const HIT_PAGE_SIZE = 20;
const TRACKER_BASE_URL = "trackerBaseUrl";
const HEARTBEAT_MS = 25000;

function readTag(body = {}) {
  return typeof body.tag === "string" ? body.tag.trim() : "";
}

function validateTag(tag) {
  if (!tag) {
    return "Tag is required";
  }
  if (tag.length > 80) {
    return "Tag is too long";
  }
  return "";
}

function publicOrigin(req) {
  const configured = process.env.PUBLIC_BASE_URL;
  if (configured) {
    return configured.replace(/\/$/, "");
  }
  return `${req.protocol}://${req.get("host")}`;
}

function resolveBaseUrl(value, req) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) {
    return { value: publicOrigin(req) };
  }
  if (raw.length > 300) {
    return { error: "Base URL is too long" };
  }

  let url;
  try {
    url = new URL(raw);
  } catch {
    return { error: "Base URL is invalid" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { error: "Base URL must start with http:// or https://" };
  }
  if (url.username || url.password || url.search || url.hash) {
    return { error: "Base URL must be an origin without a query or hash" };
  }

  const pathname = url.pathname.replace(/\/$/, "");
  return { value: `${url.origin}${pathname}` };
}

async function readStoredBaseUrl() {
  const doc = await Setting.findOne({ key: TRACKER_BASE_URL });
  return typeof doc?.value === "string" ? doc.value.trim() : "";
}

async function writeStoredBaseUrl(value) {
  await Setting.findOneAndUpdate(
    { key: TRACKER_BASE_URL },
    { value },
    { upsert: true },
  );
}

async function sharedBaseUrl(req) {
  const stored = await readStoredBaseUrl();
  if (stored) {
    return stored.replace(/\/$/, "");
  }

  const legacy = await Tracker.collection.findOne(
    { baseUrl: { $type: "string", $ne: "" } },
    { projection: { baseUrl: 1 } },
  );
  const legacyUrl = typeof legacy?.baseUrl === "string" ? legacy.baseUrl.trim() : "";
  if (legacyUrl) {
    const normalized = legacyUrl.replace(/\/$/, "");
    await writeStoredBaseUrl(normalized);
    await Tracker.collection.updateMany({}, { $unset: { baseUrl: "" } });
    return normalized;
  }

  return publicOrigin(req);
}

function present(tracker, baseUrl, hitCount = 0) {
  const image = tracker.image?.storedName
    ? {
        originalName: tracker.image.originalName,
        mimeType: tracker.image.mimeType,
        size: tracker.image.size,
        url: `${baseUrl}/media/${tracker._id}`,
      }
    : null;
  return {
    _id: tracker._id,
    tag: tracker.tag,
    image,
    hitCount,
    createdAt: tracker.createdAt,
    updatedAt: tracker.updatedAt,
  };
}

function presentHit(hit) {
  return {
    _id: hit._id,
    seenAt: hit.seenAt,
    ip: hit.ip,
    userAgent: hit.userAgent,
    browser: hit.browser,
    os: hit.os,
    device: hit.device,
    language: hit.language,
    referer: hit.referer,
  };
}

function labeled(part) {
  if (!part) {
    return "";
  }
  return [part.name, part.version].filter(Boolean).join(" ");
}

function firstLanguage(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.split(",")[0]?.split(";")[0]?.trim() || "";
}

function environmentFromRequest(req) {
  const userAgent = req.get("user-agent") || "";
  const parsed = new UAParser(userAgent).getResult();
  return {
    ip: req.ip || "",
    userAgent,
    browser: labeled(parsed.browser),
    os: labeled(parsed.os),
    device: parsed.device?.type || "desktop",
    language: firstLanguage(req.get("accept-language")),
    referer: req.get("referer") || "",
  };
}

async function recordHit(trackerId, req) {
  try {
    const hit = await TrackerHit.create({
      tracker: trackerId,
      seenAt: new Date(),
      ...environmentFromRequest(req),
    });
    const hitCount = await TrackerHit.countDocuments({ tracker: trackerId });
    publish({
      trackerId: String(trackerId),
      hitCount,
      hit: presentHit(hit),
    });
  } catch (err) {
    console.error(err);
  }
}

async function hitCountMap() {
  const rows = await TrackerHit.aggregate([
    { $group: { _id: "$tracker", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), row.count]));
}

function hasStoredImage(tracker) {
  const storedName = tracker?.image?.storedName;
  return Boolean(storedName && path.basename(storedName) === storedName);
}

function sendStoredImage(tracker, res) {
  res.set("Cache-Control", "no-store");
  res.type(tracker.image.mimeType);
  res.sendFile(tracker.image.storedName, { root: uploadDir }, (err) => {
    if (!err || res.headersSent) {
      return;
    }
    console.error(err);
    res.status(404).json({ message: "Image not found" });
  });
}

function readPage(value) {
  const page = Number.parseInt(value, 10);
  if (!Number.isFinite(page) || page < 1) {
    return 1;
  }
  return page;
}

exports.listTrackers = async (req, res) => {
  const trackers = await Tracker.find().sort({ createdAt: -1 });
  const counts = await hitCountMap();
  const baseUrl = await sharedBaseUrl(req);
  res.json(
    trackers.map((tracker) =>
      present(tracker, baseUrl, counts.get(String(tracker._id)) || 0),
    ),
  );
};

exports.getBaseUrl = async (req, res) => {
  res.json({ baseUrl: await sharedBaseUrl(req) });
};

exports.updateBaseUrl = async (req, res) => {
  const base = resolveBaseUrl(req.body?.baseUrl, req);
  if (base.error) {
    return res.status(400).json({ message: base.error });
  }
  await writeStoredBaseUrl(base.value);
  await Tracker.collection.updateMany({}, { $unset: { baseUrl: "" } });
  return res.json({ baseUrl: base.value });
};

exports.createTracker = async (req, res) => {
  const tag = readTag(req.body);
  const tagError = validateTag(tag);
  if (tagError) {
    await removeStored(req.file?.filename);
    return res.status(400).json({ message: tagError });
  }
  if (!req.file) {
    return res.status(400).json({ message: "Image is required" });
  }

  try {
    const tracker = await Tracker.create({
      tag,
      image: imageFromFile(req.file),
    });
    const baseUrl = await sharedBaseUrl(req);
    return res.status(201).json(present(tracker, baseUrl, 0));
  } catch (err) {
    await removeStored(req.file.filename);
    if (err.code === 11000) {
      return res.status(409).json({ message: "Tag already exists" });
    }
    console.error(err);
    return res.status(500).json({ message: "Could not add image" });
  }
};

exports.updateTracker = async (req, res) => {
  const tag = readTag(req.body);
  const tagError = validateTag(tag);
  if (tagError) {
    await removeStored(req.file?.filename);
    return res.status(400).json({ message: tagError });
  }

  try {
    const tracker = await Tracker.findById(req.params.id);
    if (!tracker) {
      await removeStored(req.file?.filename);
      return res.status(404).json({ message: "Image not found" });
    }

    const previous = tracker.image?.storedName;
    tracker.tag = tag;
    if (req.file) {
      tracker.image = imageFromFile(req.file);
    } else if (!previous) {
      return res.status(400).json({ message: "Image is required" });
    }
    await tracker.save();
    if (req.file && previous && previous !== req.file.filename) {
      await removeStored(previous);
    }
    const hitCount = await TrackerHit.countDocuments({ tracker: tracker._id });
    const baseUrl = await sharedBaseUrl(req);
    return res.json(present(tracker, baseUrl, hitCount));
  } catch (err) {
    await removeStored(req.file?.filename);
    if (err.code === 11000) {
      return res.status(409).json({ message: "Tag already exists" });
    }
    if (err.name === "CastError") {
      return res.status(404).json({ message: "Image not found" });
    }
    console.error(err);
    return res.status(500).json({ message: "Could not update image" });
  }
};

exports.deleteTracker = async (req, res) => {
  try {
    const tracker = await Tracker.findById(req.params.id);
    if (!tracker) {
      return res.status(404).json({ message: "Image not found" });
    }
    const storedName = tracker.image?.storedName;
    await TrackerHit.deleteMany({ tracker: tracker._id });
    await tracker.deleteOne();
    await removeStored(storedName);
    return res.json({ message: "Image deleted" });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(404).json({ message: "Image not found" });
    }
    console.error(err);
    return res.status(500).json({ message: "Could not delete image" });
  }
};

exports.listHits = async (req, res) => {
  try {
    const tracker = await Tracker.findById(req.params.id);
    if (!tracker) {
      return res.status(404).json({ message: "Image not found" });
    }

    const page = readPage(req.query.page);
    const filter = { tracker: tracker._id };
    const [total, hits] = await Promise.all([
      TrackerHit.countDocuments(filter),
      TrackerHit.find(filter)
        .sort({ seenAt: -1, _id: -1 })
        .skip((page - 1) * HIT_PAGE_SIZE)
        .limit(HIT_PAGE_SIZE),
    ]);

    return res.json({
      hits: hits.map(presentHit),
      page,
      pageSize: HIT_PAGE_SIZE,
      total,
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(404).json({ message: "Image not found" });
    }
    console.error(err);
    return res.status(500).json({ message: "Could not load environment" });
  }
};

exports.serveTrackerFile = async (req, res) => {
  try {
    const tracker = await Tracker.findById(req.params.id);
    if (!hasStoredImage(tracker)) {
      return res.status(404).json({ message: "Image not found" });
    }
    return sendStoredImage(tracker, res);
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(404).json({ message: "Image not found" });
    }
    console.error(err);
    return res.status(500).json({ message: "Could not load image" });
  }
};

exports.streamHits = (req, res) => {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();
  res.write("retry: 3000\n\n");

  let closed = false;
  let unsubscribe = () => {};
  const heartbeat = setInterval(() => {
    write(": ping\n\n");
  }, HEARTBEAT_MS);

  function close() {
    if (closed) {
      return;
    }
    closed = true;
    clearInterval(heartbeat);
    unsubscribe();
  }

  function write(chunk) {
    if (closed || res.writableEnded || res.destroyed) {
      close();
      return;
    }
    try {
      res.write(chunk);
    } catch (err) {
      console.error(err);
      close();
    }
  }

  unsubscribe = subscribe((event) => {
    write(`data: ${JSON.stringify(event)}\n\n`);
  });

  req.on("close", close);
  res.on("close", close);
  if (req.socket?.destroyed) {
    close();
  }
};

exports.serveImage = async (req, res) => {
  try {
    const tracker = await Tracker.findById(req.params.id);
    if (!hasStoredImage(tracker)) {
      return res.status(404).json({ message: "Image not found" });
    }

    await recordHit(tracker._id, req);
    return sendStoredImage(tracker, res);
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(404).json({ message: "Image not found" });
    }
    console.error(err);
    return res.status(500).json({ message: "Could not load image" });
  }
};
