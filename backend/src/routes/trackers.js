const express = require("express");
const router = express.Router();

const trackers = require("../controllers/trackers");
const { uploadImage } = require("../lib/imageFiles");
const { authenticate, requireAdmin } = require("../middleware/auth");

router.get("/", authenticate, requireAdmin, trackers.listTrackers);
router.get("/events", authenticate, requireAdmin, trackers.streamHits);
router.get("/base-url", authenticate, requireAdmin, trackers.getBaseUrl);
router.put("/base-url", authenticate, requireAdmin, trackers.updateBaseUrl);
router.post("/", authenticate, requireAdmin, uploadImage, trackers.createTracker);
router.get("/:id/file", authenticate, requireAdmin, trackers.serveTrackerFile);
router.get("/:id/hits", authenticate, requireAdmin, trackers.listHits);
router.put("/:id", authenticate, requireAdmin, uploadImage, trackers.updateTracker);
router.delete("/:id", authenticate, requireAdmin, trackers.deleteTracker);

module.exports = router;
