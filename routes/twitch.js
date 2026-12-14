const express = require("express");
const router = express.Router();
const Streamer = require("../models/Streamer");
const { searchChannels, getLiveStreamsByLogins } = require("../services/twitchApi");

router.get("/search", async (req, res) => {
  const query = (req.query.q || "").trim();
  if (!query) return res.redirect("/");

  try {
    const [searchResults, streamers] = await Promise.all([
      searchChannels(query),
      Streamer.find().sort({ createdAt: -1 }).lean(),
    ]);

    const liveMap = await getLiveStreamsByLogins(streamers.map((s) => s.login));
    const enriched = streamers.map((s) => ({
      ...s,
      live: liveMap.get(s.login) || null,
    }));

    res.render("index", {
      streamers: enriched,
      searchResults,
      searchQuery: query,
      error: null,
    });
  } catch (err) {
    console.error(err);
    res.redirect("/?error=Twitch+search+failed");
  }
});

module.exports = router;