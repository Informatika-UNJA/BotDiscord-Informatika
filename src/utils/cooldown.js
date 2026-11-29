// Cooldown per user di memori. Hilang saat restart, dan itu tidak masalah untuk cooldown.
const hits = new Map();

/** Catat pemakaian `key`. Mengembalikan sisa waktu tunggu (ms); 0 berarti boleh jalan. */
function hitCooldown(key, ms, now = Date.now()) {
  const until = hits.get(key) ?? 0;
  if (now < until) return until - now;
  hits.set(key, now + ms);
  return 0;
}

module.exports = { hitCooldown };
