const { ActivityType } = require('discord.js');
const config = require('../config/config');
const STATUS = require('../config/status');
const { stateRepo } = require('../database/repositories');
const { formatDuration } = require('./moderation');
const logger = require('./logger');

const WIB_MS = 7 * 3_600_000;
const DAY_MS = 86_400_000;
const MODES = ['online', 'idle', 'dnd'];
const COUNT_REFRESH_MS = 5 * 60_000;

function resolveIntervalSeconds(raw) {
  const n = Number(raw);
  return Math.max(15, Number.isFinite(n) && n > 0 ? n : 30);
}

function greeting(now) {
  const hour = new Date(now.getTime() + WIB_MS).getUTCHours();
  if (hour >= 4 && hour < 11) return STATUS.greetings.pagi;
  if (hour >= 11 && hour < 15) return STATUS.greetings.siang;
  if (hour >= 15 && hour < 18) return STATUS.greetings.sore;
  return STATUS.greetings.malam;
}

function countdownText(now, countdown) {
  if (!countdown?.date) return null;
  const target = Date.parse(`${countdown.date}T00:00:00+07:00`);
  if (Number.isNaN(target)) return null;
  const todayWib = new Date(now.getTime() + WIB_MS).toISOString().slice(0, 10);
  const days = Math.round((target - Date.parse(`${todayWib}T00:00:00+07:00`)) / DAY_MS);
  if (days < 0) return null;
  return days === 0 ? `${countdown.label} hari ini, semangat!` : `${countdown.label} tinggal ${days} hari lagi`;
}

/** Isi placeholder satu teks status. Null kalau ada nilai yang belum tersedia, supaya teks itu dilewati. */
function renderStatus(template, ctx) {
  const pick = ctx.pick ?? ((list) => list[Math.floor(Math.random() * list.length)]);
  const values = {
    count_user: () => ctx.countUser,
    members: () => ctx.members,
    greeting: () => greeting(ctx.now),
    countdown: () => countdownText(ctx.now, ctx.countdown),
    command: () => (ctx.commands?.length ? pick(ctx.commands) : null),
    uptime: () => formatDuration(Math.max(60_000, Math.floor(ctx.uptimeMs / 60_000) * 60_000)),
    tip: () => (STATUS.tips.length ? pick(STATUS.tips) : null),
  };

  let missing = false;
  const text = template.replace(/\{(\w+)\}/g, (match, key) => {
    if (!values[key]) return match;
    const value = values[key]();
    if (value === null || value === undefined) missing = true;
    return String(value);
  });
  return missing ? null : text.slice(0, 128); // batas custom status Discord
}

let currentText = STATUS.texts[0];

function getStatusMode() {
  const mode = stateRepo.get('presence_status');
  return MODES.includes(mode) ? mode : 'online';
}

// ActivityType.Custom menampilkan teks apa adanya, jadi tidak muncul "Watching Watching ..."
function applyPresence(client) {
  client.user.setPresence({ activities: [{ name: currentText, type: ActivityType.Custom }], status: getStatusMode() });
}

function setStatusMode(client, mode) {
  if (!MODES.includes(mode)) throw new Error(`Mode status tidak dikenal: ${mode}`);
  stateRepo.set('presence_status', mode);
  applyPresence(client);
}

function startPresenceRotation(client) {
  const guildId = config.guildId || client.guilds.cache.first()?.id;
  const startedAt = Date.now();
  let countUser = null;
  let index = 0;

  // approximate_presence_count dari REST: tidak butuh privileged intent Presence
  async function refreshCount() {
    if (!guildId) return;
    try {
      const guild = await client.guilds.fetch({ guild: guildId, force: true, withCounts: true });
      countUser = guild.approximatePresenceCount ?? null;
    } catch (err) {
      logger.warn('Gagal mengambil jumlah member online:', err.message);
    }
  }

  function tick() {
    const ctx = {
      countUser,
      members: client.guilds.cache.get(guildId)?.memberCount ?? null,
      now: new Date(),
      countdown: process.env.COUNTDOWN_DATE
        ? { date: process.env.COUNTDOWN_DATE, label: process.env.COUNTDOWN_LABEL || 'UAS' }
        : null,
      commands: [...client.commands.values()].filter((c) => !c.adminOnly).map((c) => c.data.name),
      uptimeMs: Date.now() - startedAt,
    };
    for (let i = 0; i < STATUS.texts.length; i += 1) {
      const text = renderStatus(STATUS.texts[index], ctx);
      index = (index + 1) % STATUS.texts.length;
      if (text) {
        currentText = text;
        return applyPresence(client);
      }
    }
  }

  refreshCount().finally(tick);
  setInterval(refreshCount, COUNT_REFRESH_MS);
  setInterval(tick, resolveIntervalSeconds(process.env.STATUS_INTERVAL_SECONDS) * 1000);
}

module.exports = { renderStatus, resolveIntervalSeconds, startPresenceRotation, setStatusMode, getStatusMode };
