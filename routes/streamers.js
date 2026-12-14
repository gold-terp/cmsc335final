const express = require("express");
const router = express.Router();
const Streamer = require("../models/Streamer");
const { getUserByLogin, getLiveStreamsByLogins } = require("../services/twitchApi");

router.get("/", async (req, res) => {
  try {
    const streamers = await Streamer.find().sort({ createdAt: -1 }).lean();
    const logins = streamers.map((s) => s.login);
    const liveMap = await getLiveStreamsByLogins(logins);

    const enriched = streamers.map((s) => ({
      ...s,
      live: liveMap.get(s.login) || null,
    }));

    res.render("index", {
      streamers: enriched,
      searchResults: null,
      searchQuery: "",
      error: req.query.error || null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).render("index", {
      streamers: [],
      searchResults: null,
      searchQuery: "",
      error: "Failed to load watchlist. Check your MongoDB and Twitch API credentials.",
    });
  }
});

router.post("/streamers", async (req, res) => {
  const { username, note, priority } = req.body;

  if (!username || !username.trim()) {
    return res.redirect("/?error=Please+enter+a+Twitch+username");
  }

  try {
    const user = await getUserByLogin(username);
    if (!user) {
      return res.redirect(`/?error=Twitch+user+%22${encodeURIComponent(username)}%22+not+found`);
    }

    await Streamer.findOneAndUpdate(
      { twitchId: user.id },
      {
        twitchId: user.id,
        login: user.login,
        displayName: user.display_name,
        profileImageUrl: user.profile_image_url,
        description: user.description,
        note: note ? note.trim() : "",
        priority: priority || "Medium",
      },
      { upsert: true, new: true }
    );

    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.redirect("/?error=Could+not+save+streamer");
  }
});

router.post("/streamers/:id/delete", async (req, res) => {
  try {
    await Streamer.findByIdAndDelete(req.params.id);
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.redirect("/?error=Could+not+delete+streamer");
  }
});

module.exports = router;