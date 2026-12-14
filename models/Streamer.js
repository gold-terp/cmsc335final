const mongoose = require("mongoose");

const streamerSchema = new mongoose.Schema(
  {
    twitchId: { type: String, required: true, unique: true },
    login: { type: String, required: true, lowercase: true, trim: true },
    displayName: { type: String, required: true },
    profileImageUrl: { type: String, default: "" },
    description: { type: String, default: "" },
    note: { type: String, default: "" },
    priority: {
      type: String,
      enum: ["High", "Medium", "Low"],
      default: "Medium",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Streamer", streamerSchema);