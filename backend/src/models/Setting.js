const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const settingSchema = new Schema({
  key: {
    type: String,
    required: true,
    unique: true,
  },
  value: {
    type: String,
    default: "",
  },
});

module.exports = mongoose.model("Setting", settingSchema);
