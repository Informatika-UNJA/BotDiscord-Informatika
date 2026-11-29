const { MessageFlags } = require('discord.js');
const config = require('../config/config');
const { COLORS } = require('../config/messages');
const GIFS = require('../config/gifs');
const { makeEmbed, truncate } = require('./embeds');
const logger = require('./logger');

const UNITS = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };

/** "10m", "2h", "1d", "1h30m" -> milidetik. Null kalau formatnya salah atau hasilnya 0. */
function parseDuration(input) {
  const text = String(input ?? '').toLowerCase().replace(/\s+/g, '');
  if (!/^(\d{1,6}[smhdw])+$/.test(text)) return null;
  let ms = 0;
  for (const [, n, unit] of text.matchAll(/(\d+)([smhdw])/g)) ms += Number(n) * UNITS[unit];
  return ms > 0 ? ms : null;
}

function formatDuration(ms) {
  let rest = Math.round(ms / 1000);
  const parts = [];
  for (const [label, sec] of [['hari', 86_400], ['jam', 3_600], ['menit', 60], ['detik', 1]]) {
    const n = Math.floor(rest / sec);
    if (n) parts.push(`${n} ${label}`);
    rest -= n * sec;
  }
  return parts.join(' ') || '0 detik';
}

/** Aturan target moderasi. Mengembalikan pesan penolakan, atau null kalau aman. */
function checkTarget({ executor, target, me, ownerId }) {
  if (target.id === executor.id) return 'Kamu tidak bisa menarget diri sendiri';
  if (target.id === me.id) return 'Itu aku, bot-nya. Aku tidak bisa menarget diriku sendiri';
  if (target.id === ownerId) return 'Owner server tidak bisa ditarget';
  if (executor.id !== ownerId && target.roles.highest.position >= executor.roles.highest.position) {
    return 'Role tertinggi member itu sama atau lebih tinggi dari role kamu';
  }
  if (target.roles.highest.position >= me.roles.highest.position) {
    return 'Role member itu sama atau lebih tinggi dari role bot. Pindahkan role bot ke atasnya di Server Settings > Roles';
  }
  return null;
}

/** /role tidak boleh dipakai memberi hak lebih tinggi dari yang dimiliki pemakainya. */
function checkRoleAssignable({ executor, me, role, ownerId }) {
  if (role.id === executor.guild.id) return 'Role @everyone tidak bisa diberikan atau dicabut';
  if (role.managed) return 'Role itu dikelola bot atau integrasi lain, jadi tidak bisa diatur manual';
  const isOwner = executor.id === ownerId;
  if (!isOwner && role.position >= executor.roles.highest.position) {
    return 'Role itu sama atau lebih tinggi dari role tertinggi kamu';
  }
  if (role.position >= me.roles.highest.position) {
    return 'Role itu ada di atas role bot. Pindahkan role bot ke atasnya di Server Settings > Roles';
  }
  if (!isOwner && !executor.permissions.has(role.permissions)) {
    return 'Role itu punya izin yang kamu sendiri tidak punya, jadi tidak bisa kamu berikan';
  }
  return null;
}

const reasonOption = (o) => o.setName('alasan').setDescription('Alasannya (ikut tercatat di audit log)').setMaxLength(400);

const getReason = (interaction) => interaction.options.getString('alasan')?.trim() || 'Tanpa alasan';

// Audit log mencatat bot sebagai pelaku, jadi nama moderatornya ditulis di alasan.
const auditReason = (interaction, reason) => truncate(`${reason} | oleh ${interaction.user.username}`, 512);

async function fetchMember(interaction, option = 'user') {
  const user = interaction.options.getUser(option);
  return user ? interaction.guild.members.fetch(user.id).catch(() => null) : null;
}

function deny(interaction, text) {
  const payload = {
    embeds: [makeEmbed({ color: COLORS.danger, description: `❌ ${text}` })],
    flags: MessageFlags.Ephemeral,
  };
  return interaction.deferred || interaction.replied ? interaction.editReply(payload) : interaction.reply(payload);
}

/** Cek izin bot (di server, atau di channel tertentu). Pesan penolakan atau null. */
function botMissing(interaction, perms, channel) {
  const me = interaction.guild.members.me;
  const have = channel ? channel.permissionsFor(me) : me.permissions;
  const missing = have ? have.missing(perms) : perms;
  return missing.length ? `Bot belum punya izin ${missing.join(', ')}` : null;
}

const targetProblem = (interaction, target) =>
  checkTarget({
    executor: interaction.member,
    target,
    me: interaction.guild.members.me,
    ownerId: interaction.guild.ownerId,
  });

function actionEmbed({ interaction, title, color, target, reason, duration, description }) {
  const embed = makeEmbed({ color, title, description }).addFields(
    { name: 'Moderator', value: `${interaction.user}`, inline: true },
    { name: 'Target', value: `${target} (\`${target.id}\`)`, inline: true }
  );
  if (duration) embed.addFields({ name: 'Durasi', value: duration, inline: true });
  return embed.addFields({ name: 'Alasan', value: truncate(reason, 1024) }).setTimestamp();
}

async function sendModLog(guild, embed) {
  if (!config.modLogChannelId) return;
  try {
    const channel = guild.channels.cache.get(config.modLogChannelId) ?? (await guild.channels.fetch(config.modLogChannelId));
    await channel?.send({ embeds: [embed] });
  } catch (err) {
    logger.warn('Gagal mengirim log moderasi:', err.message);
  }
}

async function tryDM(user, payload) {
  try {
    await user.send(payload);
    return true;
  } catch {
    return false;
  }
}

function pickGif(kind) {
  const list = GIFS[kind] || [];
  return list.length ? list[Math.floor(Math.random() * list.length)] : null;
}

module.exports = {
  parseDuration,
  formatDuration,
  checkTarget,
  checkRoleAssignable,
  reasonOption,
  getReason,
  auditReason,
  fetchMember,
  deny,
  botMissing,
  targetProblem,
  actionEmbed,
  sendModLog,
  tryDM,
  pickGif,
};
