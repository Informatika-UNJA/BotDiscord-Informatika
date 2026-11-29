require('dotenv').config();

/** Angka dari env dengan default dan batas aman. */
function envNumber(name, fallback, min, max) {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && process.env[name] !== '' ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}

const config = {
  token: process.env.DISCORD_TOKEN,
  clientId: process.env.CLIENT_ID,
  guildId: process.env.GUILD_ID || null,

  // Role "ADMIN IF" — kalau ID kosong, sistem fallback mencocokkan berdasarkan nama role.
  adminRoleId: process.env.ADMIN_ROLE_ID || null,
  adminRoleNameFallback: 'ADMIN IF',

  verifiedRoleId: process.env.VERIFIED_ROLE_ID || null,

  // Role default "Netral" — otomatis DICABUT dari member setelah verifikasi berhasil.
  // Kalau ID kosong, sistem fallback mencocokkan role bernama persis "Netral" (case-insensitive).
  netralRoleId: process.env.NETRAL_ROLE_ID || null,
  netralRoleNameFallback: 'Netral',

  databasePath: process.env.DATABASE_PATH || './data/bot.sqlite',

  // Channel log moderasi (opsional). Kosong = tidak ada log.
  modLogChannelId: process.env.MOD_LOG_CHANNEL_ID || null,

  // Link website himpunan di /help
  himpunanUrl: process.env.HIMPUNAN_URL || 'https://hmifunja.my.id',

  // /video (yt-dlp). Default dibuat hemat untuk server kecil seperti fps.ms.
  video: {
    bin: process.env.YTDLP_PATH || 'yt-dlp',
    maxDurationSeconds: envNumber('VIDEO_MAX_DURATION_SECONDS', 180, 10, 1800),
    cooldownSeconds: envNumber('VIDEO_COOLDOWN_SECONDS', 60, 0, 3600),
    maxConcurrent: envNumber('VIDEO_MAX_CONCURRENT', 1, 1, 2),
    timeoutSeconds: envNumber('VIDEO_TIMEOUT_SECONDS', 240, 30, 240),
  },
};

function assertRequiredEnv() {
  const missing = [];
  if (!config.token) missing.push('DISCORD_TOKEN');
  if (!config.clientId) missing.push('CLIENT_ID');

  if (missing.length > 0) {
    throw new Error(
      `Environment variable berikut belum diisi di file .env: ${missing.join(', ')}`
    );
  }
}

module.exports = { ...config, assertRequiredEnv };
