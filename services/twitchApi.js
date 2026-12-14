let cachedToken = null;
let tokenExpiresAt = 0;

async function getAppAccessToken() {
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) {
    return cachedToken;
  }

  const params = new URLSearchParams({
    client_id: process.env.TWITCH_CLIENT_ID,
    client_secret: process.env.TWITCH_CLIENT_SECRET,
    grant_type: "client_credentials",
  });

  const res = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: params,
  });

  if (!res.ok) {
    throw new Error(`Twitch OAuth failed: ${res.status}`);
  }

  const data = await res.json();
  cachedToken = data.access_token;
  tokenExpiresAt = Date.now() + data.expires_in * 1000;
  return cachedToken;
}

async function twitchFetch(endpoint) {
  const token = await getAppAccessToken();
  const res = await fetch(`https://api.twitch.tv/helix${endpoint}`, {
    headers: {
      "Client-Id": process.env.TWITCH_CLIENT_ID,
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Twitch API error (${res.status}) on ${endpoint}`);
  }

  return res.json();
}

async function getUserByLogin(login) {
  const clean = encodeURIComponent(login.trim().toLowerCase());
  const data = await twitchFetch(`/users?login=${clean}`);
  return data.data[0] || null;
}

async function getLiveStreamsByLogins(logins) {
  if (!logins.length) return new Map();

  const query = logins
    .map((l) => `user_login=${encodeURIComponent(l.toLowerCase())}`)
    .join("&");

  const data = await twitchFetch(`/streams?${query}`);
  const liveMap = new Map();
  for (const stream of data.data) {
    liveMap.set(stream.user_login.toLowerCase(), stream);
  }
  return liveMap;
}

async function searchChannels(query) {
  const clean = encodeURIComponent(query.trim());
  const data = await twitchFetch(`/search/channels?query=${clean}&first=6`);
  return data.data || [];
}

module.exports = {
  getUserByLogin,
  getLiveStreamsByLogins,
  searchChannels,
};