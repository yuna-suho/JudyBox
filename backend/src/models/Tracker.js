const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const imageSchema = new Schema(
  {
    storedName: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { _id: false },
);

const trackerSchema = new Schema({
  tag: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  // Public image for this tracker. Served at /media/:id and left uncached
  // so a later request can record the viewer's environment.
  image: imageSchema,
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

trackerSchema.pre("save", function () {
  this.updatedAt = new Date();
});

module.exports = mongoose.model("Tracker", trackerSchema);
