const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const trackerHitSchema = new Schema({
  tracker: {
    type: Schema.Types.ObjectId,
    ref: "Tracker",
    required: true,
  },
  seenAt: {
    type: Date,
    required: true,
    default: Date.now,
  },
  ip: {
    type: String,
    default: "",
  },
  userAgent: {
    type: String,
    default: "",
  },
  browser: {
    type: String,
    default: "",
  },
  os: {
    type: String,
    default: "",
  },
  device: {
    type: String,
    default: "",
  },
  language: {
    type: String,
    default: "",
  },
  referer: {
    type: String,
    default: "",
  },
});

trackerHitSchema.index({ tracker: 1, seenAt: -1 });

module.exports = mongoose.model("TrackerHit", trackerHitSchema);
