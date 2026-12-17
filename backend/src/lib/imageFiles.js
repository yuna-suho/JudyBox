const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const uploadDir = path.join(__dirname, "..", "..", "uploads");

const extensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
};

function ensureUploadDir() {
  return fs.mkdir(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    ensureUploadDir()
      .then(() => cb(null, uploadDir))
      .catch(cb);
  },
  filename(_req, file, cb) {
    cb(null, `${crypto.randomUUID()}${extensions[file.mimetype] || ""}`);
  },
});

function fileFilter(_req, file, cb) {
  if (extensions[file.mimetype]) {
    cb(null, true);
    return;
  }
  cb(new Error("Image type is invalid"));
}

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
});

function uploadImage(req, res, next) {
  upload.single("image")(req, res, (err) => {
    if (!err) {
      next();
      return;
    }
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(400).json({ message: "Image must be 5MB or smaller" });
      return;
    }
    if (err.message === "Image type is invalid") {
      res.status(400).json({ message: "Image type is invalid" });
      return;
    }
    console.error(err);
    res.status(400).json({ message: "Could not upload image" });
  });
}

async function removeStored(storedName) {
  if (!storedName) {
    return;
  }
  try {
    await fs.unlink(path.join(uploadDir, path.basename(storedName)));
  } catch (err) {
    if (err.code !== "ENOENT") {
      console.error(err);
    }
  }
}

function imageFromFile(file) {
  return {
    storedName: file.filename,
    originalName: path.basename(file.originalname || "image"),
    mimeType: file.mimetype,
    size: file.size,
  };
}

module.exports = {
  uploadDir,
  uploadImage,
  removeStored,
  imageFromFile,
};
