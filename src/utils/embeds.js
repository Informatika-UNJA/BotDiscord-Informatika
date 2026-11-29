const { EmbedBuilder } = require('discord.js');
const { COLORS, FOOTER_TEXT, WELCOME, LEAVE, VERIFY_PANEL, VERIFY_RESULT, KOMTING, ANNOUNCEMENT } = require('../config/messages');

const FOOTER_SUBTEXT = `-# ${FOOTER_TEXT}`;

function truncate(str, max) {
  const text = String(str ?? '');
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

function addSubtext(text) {
  if (text.endsWith(FOOTER_SUBTEXT)) return text;
  return `${truncate(text, 2000 - FOOTER_SUBTEXT.length - 1)}\n${FOOTER_SUBTEXT}`;
}

/** Pasang footer standar ke payload balasan apa pun (string, embed, teks, atau file). Aman dipanggil dua kali. */
function withFooter(payload) {
  if (typeof payload === 'string') return { content: addSubtext(payload) };
  if (!payload || typeof payload !== 'object') return payload;

  const out = { ...payload };
  if (out.embeds?.length) {
    out.embeds = out.embeds.map((e) => EmbedBuilder.from(e).setFooter({ text: FOOTER_TEXT }));
  } else if (typeof out.content === 'string' && out.content) {
    out.content = addSubtext(out.content);
  } else if (out.files?.length || out.poll) {
    out.content = FOOTER_SUBTEXT;
  }
  return out;
}

/** Embed dasar untuk fitur baru: warna dari palet, judul/deskripsi dipotong sesuai batas Discord, footer standar. */
function makeEmbed({ color = COLORS.primary, title, description } = {}) {
  const embed = new EmbedBuilder().setColor(color).setFooter({ text: FOOTER_TEXT });
  if (title) embed.setTitle(truncate(title, 256));
  if (description) embed.setDescription(truncate(description, 4096));
  return embed;
}

function fill(template, vars) {
  return Object.entries(vars).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, value),
    template
  );
}

/* ---------------------- WELCOME / LEAVE ---------------------- */
function buildWelcomeEmbed(member) {
  return new EmbedBuilder()
    .setColor(COLORS.primary)
    .setAuthor({ name: member.guild.name, iconURL: member.guild.iconURL() || undefined })
    .setTitle(WELCOME.title)
    .setDescription(fill(WELCOME.descriptionTemplate, { member: `${member}` }))
    .addFields({ name: '👋 Pesan untukmu', value: WELCOME.field })
    .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
    .setFooter({
      text: fill(WELCOME.footerTemplate, { count: member.guild.memberCount }),
      iconURL: member.guild.iconURL() || undefined,
    })
    .setTimestamp();
}

function buildLeaveEmbed(member) {
  const tag = member.user?.tag || member.user?.username || 'Seseorang';
  return new EmbedBuilder()
    .setColor(COLORS.leave)
    .setAuthor({ name: member.guild.name, iconURL: member.guild.iconURL() || undefined })
    .setTitle(LEAVE.title)
    .setDescription(fill(LEAVE.descriptionTemplate, { tag }))
    .addFields({ name: '💬 Pesan perpisahan', value: LEAVE.field })
    .setThumbnail(member.user?.displayAvatarURL({ size: 256 }) || null)
    .setFooter({
      text: fill(LEAVE.footerTemplate, { count: member.guild.memberCount }),
      iconURL: member.guild.iconURL() || undefined,
    })
    .setTimestamp();
}

/* ---------------------- VERIFIKASI ---------------------- */
function buildVerifyPanelEmbed() {
  return new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(VERIFY_PANEL.title)
    .setDescription(VERIFY_PANEL.description)
    .addFields({ name: VERIFY_PANEL.rulesFieldName, value: VERIFY_PANEL.rulesFieldValue })
    .setFooter({ text: FOOTER_TEXT })
    .setTimestamp();
}

function buildVerifyErrorEmbed(title, description) {
  return new EmbedBuilder().setColor(COLORS.danger).setTitle(title).setDescription(description).setTimestamp();
}

function buildVerifyInfoEmbed(title, description) {
  return new EmbedBuilder().setColor(COLORS.warning).setTitle(title).setDescription(description).setTimestamp();
}

function buildVerifySuccessEmbed({ nama, nim, angkatan, jabatan, roleMentions }) {
  const embed = new EmbedBuilder()
    .setColor(COLORS.success)
    .setTitle(VERIFY_RESULT.successTitle)
    .setDescription(fill(VERIFY_RESULT.successDescBase, { nama }))
    .addFields(
      { name: 'Nama lengkap', value: nama, inline: true },
      { name: 'NIM', value: nim, inline: true },
      { name: 'Angkatan', value: angkatan, inline: true }
    )
    .setFooter({ text: VERIFY_RESULT.successFooter })
    .setTimestamp();

  if (jabatan) {
    embed.addFields({ name: 'Jabatan', value: jabatan, inline: true });
  }
  if (roleMentions && roleMentions.length > 0) {
    embed.addFields({ name: 'Role yang diberikan', value: roleMentions.join(', ') });
  }
  return embed;
}

/* ---------------------- KOMTING ---------------------- */
function buildKomtingSuccessEmbed({ jumlah, total, label, channelMentions }) {
  return new EmbedBuilder()
    .setColor(COLORS.success)
    .setTitle(KOMTING.successTitle)
    .setDescription(fill(KOMTING.successDescTemplate, { jumlah, total, label }))
    .addFields({ name: 'Voice Channel', value: channelMentions.join('\n') })
    .setTimestamp();
}

function buildKomtingCloseEmbed() {
  return new EmbedBuilder()
    .setColor(COLORS.info)
    .setTitle(KOMTING.closeSuccessTitle)
    .setDescription(KOMTING.closeSuccessDesc)
    .setTimestamp();
}

function buildKomtingNoSessionEmbed() {
  return new EmbedBuilder()
    .setColor(COLORS.warning)
    .setTitle(KOMTING.noSessionTitle)
    .setDescription(KOMTING.noSessionDesc)
    .setTimestamp();
}

/* ---------------------- PENGUMUMAN ---------------------- */
function buildAnnouncementEmbed({ judul, pesan, guild, imageUrl, thumbnailUrl, color, fields = [] }) {
  const embed = new EmbedBuilder()
    .setColor(color ?? ANNOUNCEMENT.color)
    .setAuthor({ name: ANNOUNCEMENT.authorName, iconURL: guild?.iconURL() || undefined })
    .setTitle(truncate(judul, 256))
    .setFooter({ text: FOOTER_TEXT })
    .setTimestamp();

  if (pesan) embed.setDescription(truncate(pesan, 4096));
  if (fields.length) embed.addFields(fields.map((f) => ({ ...f, value: truncate(f.value, 1024) })));
  if (imageUrl) embed.setImage(imageUrl);
  if (thumbnailUrl) embed.setThumbnail(thumbnailUrl);
  return embed;
}

module.exports = {
  truncate,
  withFooter,
  makeEmbed,
  buildWelcomeEmbed,
  buildLeaveEmbed,
  buildVerifyPanelEmbed,
  buildVerifyErrorEmbed,
  buildVerifyInfoEmbed,
  buildVerifySuccessEmbed,
  buildKomtingSuccessEmbed,
  buildKomtingCloseEmbed,
  buildKomtingNoSessionEmbed,
  buildAnnouncementEmbed,
};
