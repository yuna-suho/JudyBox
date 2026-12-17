const express = require("express");
const router = express.Router();

const users = require("./users");
const trackers = require("./trackers");
const { serveImage } = require("../controllers/trackers");

router.get("/", (req, res) => {
  res.send("Hello World");
});

router.use("/users", users);
router.use("/trackers", trackers);
router.get("/media/:id", serveImage);

module.exports = router;
