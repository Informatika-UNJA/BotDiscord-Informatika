const {
  SlashCommandBuilder,
  ChannelType,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  MessageFlags,
} = require('discord.js');
const { buildAnnouncementEmbed, makeEmbed, withFooter } = require('../../utils/embeds');
const { COLORS, ANNOUNCE_COLORS, ANNOUNCEMENT } = require('../../config/messages');
const { isAdmin } = require('../../utils/permissions');
const { disableComponents } = require('../../utils/components');
const { deny } = require('../../utils/moderation');

const TARGETABLE_CHANNEL_TYPES = [ChannelType.GuildText, ChannelType.GuildAnnouncement];
const COLOR_CHOICES = Object.keys(ANNOUNCE_COLORS).map((key) => ({ name: key[0].toUpperCase() + key.slice(1), value: key }));

// Template cepat. fields = [id input, nama field di embed, contoh isian]
const TEMPLATES = {
  info: { label: 'Info', icon: '📢', color: 'info', fields: [] },
  penting: { label: 'Penting', icon: '❗', color: 'penting', fields: [] },
  tugas: {
    label: 'Tugas / Deadline',
    icon: '📝',
    color: 'tugas',
    link: true,
    fields: [
      ['matkul', 'Mata kuliah', 'Contoh: Pemrograman Web'],
      ['deadline', 'Deadline', 'Contoh: Jumat, 28 Nov 23.59 WIB'],
    ],
  },
  event: {
    label: 'Event',
    icon: '📅',
    color: 'event',
    link: true,
    fields: [
      ['tanggal', 'Tanggal', 'Contoh: Sabtu, 6 Des 2026 09.00 WIB'],
      ['tempat', 'Tempat', 'Contoh: Aula kampus'],
    ],
  },
};

/* ---------------------- helper (diuji di test/pengumuman.test.js) ---------------------- */

/** Warna dari hex (prioritas) atau preset. 'invalid' kalau hex salah, null kalau tidak diisi. */
function resolveColor(preset, hex) {
  if (hex) {
    const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    return match ? parseInt(match[1], 16) : 'invalid';
  }
  return preset ? (ANNOUNCE_COLORS[preset] ?? null) : null;
}

function isHttpUrl(value) {
  if (!value || value.length > 512) return false;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

// Disimpan di customId tombol supaya preview tetap bisa dikirim walau bot sempat restart
const encodeMention = ({ everyone, roleId }) => (everyone ? 'e' : roleId || 'n');

function decodeMention(code) {
  if (code === 'e') return { content: '@everyone', allowedMentions: { parse: ['everyone'] } };
  if (/^\d{17,20}$/.test(code)) return { content: `<@&${code}>`, allowedMentions: { roles: [code] } };
  return { content: undefined, allowedMentions: { parse: [] } };
}

function mentionLabel(code) {
  if (code === 'e') return ' (dengan tag @everyone)';
  if (/^\d{17,20}$/.test(code)) return ` (dengan mention <@&${code}>)`;
  return '';
}

const linkRow = (label, url) =>
  new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel(label).setURL(url).setStyle(ButtonStyle.Link));

/* ---------------------- definisi command ---------------------- */

module.exports = {
  adminOnly: true, // Sengaja dibatasi ke admin karena command ini bisa nge-tag @everyone
  helpers: { resolveColor, isHttpUrl, encodeMention, decodeMention },
  data: new SlashCommandBuilder()
    .setName('pengumuman')
    .setDescription('Kirim pengumuman resmi atau polling ke sebuah channel (khusus ADMIN IF)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addSubcommand((sub) =>
      sub
        .setName('kirim')
        .setDescription('Kirim pengumuman bergaya embed')
        .addStringOption((o) =>
          o.setName('judul').setDescription('Judul pengumuman').setRequired(true).setMinLength(1).setMaxLength(256)
        )
        .addStringOption((o) =>
          o
            .setName('pesan')
            .setDescription('Isi pengumuman. Ketik \\n untuk baris baru, markdown boleh')
            .setRequired(true)
            .setMinLength(1)
            .setMaxLength(4000)
        )
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('Channel tujuan (default: channel ini)')
            .addChannelTypes(...TARGETABLE_CHANNEL_TYPES)
            .setRequired(false)
        )
        .addAttachmentOption((o) =>
          o.setName('gambar').setDescription('Banner, tampil besar di bawah pengumuman').setRequired(false)
        )
        .addBooleanOption((o) =>
          o
            .setName('tag_everyone')
            .setDescription('Tag @everyone? Default: false (tidak nge-tag siapa pun)')
            .setRequired(false)
        )
        .addStringOption((o) => o.setName('warna').setDescription('Warna preset embed').addChoices(...COLOR_CHOICES))
        .addStringOption((o) =>
          o.setName('warna_hex').setDescription('Warna bebas dalam hex, contoh #5865F2 (mengalahkan preset)').setMaxLength(7)
        )
        .addAttachmentOption((o) => o.setName('thumbnail').setDescription('Gambar kecil di pojok kanan atas'))
        .addRoleOption((o) => o.setName('mention_role').setDescription('Role yang di-mention (cuma role ini yang kena ping)'))
        .addStringOption((o) => o.setName('tombol_label').setDescription('Teks tombol link, contoh: Daftar di sini').setMaxLength(80))
        .addStringOption((o) => o.setName('tombol_url').setDescription('Link tujuan tombol (https://...)').setMaxLength(512))
        .addBooleanOption((o) =>
          o.setName('preview').setDescription('Lihat preview dulu sebelum terkirim? Default: true')
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('template')
        .setDescription('Tulis pengumuman lewat form: Info, Penting, Tugas/Deadline, atau Event')
        .addStringOption((o) =>
          o
            .setName('jenis')
            .setDescription('Jenis template')
            .setRequired(true)
            .addChoices(...Object.entries(TEMPLATES).map(([value, t]) => ({ name: t.label, value })))
        )
        .addChannelOption((o) =>
          o.setName('channel').setDescription('Channel tujuan (default: channel ini)').addChannelTypes(...TARGETABLE_CHANNEL_TYPES)
        )
        .addStringOption((o) => o.setName('warna').setDescription('Ganti warna bawaan template').addChoices(...COLOR_CHOICES))
        .addRoleOption((o) => o.setName('mention_role').setDescription('Role yang di-mention (cuma role ini yang kena ping)'))
        .addBooleanOption((o) => o.setName('tag_everyone').setDescription('Tag @everyone? Default: false'))
    )
    .addSubcommand((sub) =>
      sub
        .setName('polling')
        .setDescription('Bikin polling native Discord (2 sampai 10 opsi)')
        .addStringOption((o) =>
          o.setName('pertanyaan').setDescription('Pertanyaan polling').setRequired(true).setMinLength(1).setMaxLength(300)
        )
        .addStringOption((o) => o.setName('opsi1').setDescription('Opsi jawaban 1').setRequired(true).setMaxLength(55))
        .addStringOption((o) => o.setName('opsi2').setDescription('Opsi jawaban 2').setRequired(true).setMaxLength(55))
        .addStringOption((o) => o.setName('opsi3').setDescription('Opsi jawaban 3 (opsional)').setRequired(false).setMaxLength(55))
        .addStringOption((o) => o.setName('opsi4').setDescription('Opsi jawaban 4 (opsional)').setRequired(false).setMaxLength(55))
        .addStringOption((o) => o.setName('opsi5').setDescription('Opsi jawaban 5 (opsional)').setRequired(false).setMaxLength(55))
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('Channel tujuan (default: channel ini)')
            .addChannelTypes(...TARGETABLE_CHANNEL_TYPES)
            .setRequired(false)
        )
        .addIntegerOption((o) =>
          o
            .setName('durasi_jam')
            .setDescription('Durasi polling dalam jam (default: 24)')
            .setMinValue(1)
            .setMaxValue(720)
            .setRequired(false)
        )
        .addBooleanOption((o) =>
          o.setName('multi_pilih').setDescription('Boleh pilih lebih dari 1 jawaban? Default: false').setRequired(false)
        )
        .addBooleanOption((o) =>
          o
            .setName('tag_everyone')
            .setDescription('Tag @everyone? Default: false (tidak nge-tag siapa pun)')
            .setRequired(false)
        )
        .addStringOption((o) => o.setName('opsi6').setDescription('Opsi jawaban 6 (opsional)').setMaxLength(55))
        .addStringOption((o) => o.setName('opsi7').setDescription('Opsi jawaban 7 (opsional)').setMaxLength(55))
        .addStringOption((o) => o.setName('opsi8').setDescription('Opsi jawaban 8 (opsional)').setMaxLength(55))
        .addStringOption((o) => o.setName('opsi9').setDescription('Opsi jawaban 9 (opsional)').setMaxLength(55))
        .addStringOption((o) => o.setName('opsi10').setDescription('Opsi jawaban 10 (opsional)').setMaxLength(55))
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'kirim') return handleKirim(interaction);
    if (sub === 'template') return handleTemplate(interaction);
    if (sub === 'polling') return handlePolling(interaction);
  },

  async handleComponent(interaction) {
    const [, action, ...args] = interaction.customId.split(':');
    if (action === 'pollclose') return handlePollClose(interaction, args[0]);
    if (!isAdmin(interaction.member)) return deny(interaction, 'Tombol ini khusus admin');
    if (action === 'send') return handleSend(interaction, args[0], args[1]);
    if (action === 'tpl') return handleTemplateSubmit(interaction, ...args);
    if (action === 'cancel') {
      return interaction.update({ content: 'Oke, pengumumannya dibatalkan. Tidak ada yang terkirim', embeds: [], components: [] });
    }
  },
};

/* ---------------------- pengumuman ---------------------- */

async function sendAnnouncement(interaction, channel, mentionCode, payload) {
  const missing = channel
    .permissionsFor(interaction.guild.members.me)
    ?.missing([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks]);
  if (missing?.length) return `Bot belum punya izin ${missing.join(', ')} di ${channel}`;

  const { content, allowedMentions } = decodeMention(mentionCode);
  try {
    await channel.send({ ...payload, content, allowedMentions });
    return null;
  } catch (err) {
    return `Gagal mengirim pengumuman: ${err.message}`;
  }
}

function showPreview(interaction, { embed, rows, channel, mention }) {
  const controls = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`pengumuman:send:${channel.id}:${mention}`).setLabel('Kirim').setEmoji('📨').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('pengumuman:cancel').setLabel('Batal').setStyle(ButtonStyle.Secondary)
  );
  return interaction.reply({
    content: `👀 Ini preview-nya. Kalau sudah oke, tekan Kirim untuk mengirim ke ${channel}${mentionLabel(mention)}`,
    embeds: [embed],
    components: [...rows, controls],
    allowedMentions: { parse: [] },
    flags: MessageFlags.Ephemeral,
  });
}

async function handleKirim(interaction) {
  const o = interaction.options;
  const channel = o.getChannel('channel') || interaction.channel;
  const gambar = o.getAttachment('gambar');
  const thumbnail = o.getAttachment('thumbnail');
  const label = o.getString('tombol_label')?.trim();
  const url = o.getString('tombol_url')?.trim();
  const color = resolveColor(o.getString('warna'), o.getString('warna_hex'));

  const problem =
    (!channel.isTextBased() && 'Channel yang dipilih bukan text channel') ||
    (color === 'invalid' && 'Format warna_hex salah. Contoh yang benar: #5865F2') ||
    ([gambar, thumbnail].some((a) => a && !a.contentType?.startsWith('image/')) && 'Gambar dan thumbnail harus file gambar') ||
    (Boolean(label) !== Boolean(url) && 'Isi tombol_label dan tombol_url dua-duanya, atau kosongkan dua-duanya') ||
    (url && !isHttpUrl(url) && 'tombol_url harus link yang diawali https://');
  if (problem) return deny(interaction, problem);

  const embed = buildAnnouncementEmbed({
    judul: o.getString('judul'),
    pesan: o.getString('pesan').replaceAll('\\n', '\n'),
    guild: interaction.guild,
    imageUrl: gambar?.url,
    thumbnailUrl: thumbnail?.url,
    color,
  });
  const rows = label ? [linkRow(label, url)] : [];
  const mention = encodeMention({ everyone: o.getBoolean('tag_everyone') ?? false, roleId: o.getRole('mention_role')?.id });

  if (o.getBoolean('preview') ?? true) return showPreview(interaction, { embed, rows, channel, mention });

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const error = await sendAnnouncement(interaction, channel, mention, { embeds: [embed], components: rows });
  if (error) return deny(interaction, error);
  return interaction.editReply({
    embeds: [makeEmbed({ color: COLORS.success, description: `✅ Pengumuman sudah dikirim ke ${channel}${mentionLabel(mention)}` })],
  });
}

async function handleSend(interaction, channelId, mention) {
  await interaction.deferUpdate();
  const channel = interaction.guild.channels.cache.get(channelId);
  if (!channel) return interaction.editReply({ content: '❌ Channel tujuannya sudah tidak ada', embeds: [], components: [] });

  // Isi pengumuman diambil dari embed preview itu sendiri, jadi tidak perlu disimpan di memori
  const linkRows = interaction.message.components.filter((row) => row.components.every((c) => c.style === ButtonStyle.Link));
  const error = await sendAnnouncement(interaction, channel, mention, { embeds: interaction.message.embeds, components: linkRows });
  if (error) return interaction.editReply({ content: `❌ ${error}`, embeds: interaction.message.embeds, components: interaction.message.components });

  return interaction.editReply({ content: `✅ Pengumuman terkirim ke ${channel}${mentionLabel(mention)}`, embeds: [], components: [] });
}

async function handleTemplate(interaction) {
  const o = interaction.options;
  const jenis = o.getString('jenis');
  const tpl = TEMPLATES[jenis];
  const channel = o.getChannel('channel') || interaction.channel;
  if (!channel.isTextBased()) return deny(interaction, 'Channel yang dipilih bukan text channel');

  const mention = encodeMention({ everyone: o.getBoolean('tag_everyone') ?? false, roleId: o.getRole('mention_role')?.id });
  const warna = o.getString('warna') || tpl.color;

  const input = (id, label, style, { required = true, max = 100, placeholder } = {}) => {
    const field = new TextInputBuilder().setCustomId(id).setLabel(label).setStyle(style).setRequired(required).setMaxLength(max);
    if (placeholder) field.setPlaceholder(placeholder);
    return new ActionRowBuilder().addComponents(field);
  };

  const rows = [input('judul', 'Judul', TextInputStyle.Short, { max: 240 })];
  for (const [id, label, placeholder] of tpl.fields) rows.push(input(id, label, TextInputStyle.Short, { placeholder }));
  if (tpl.link) rows.push(input('link', 'Link (opsional)', TextInputStyle.Short, { required: false, max: 500, placeholder: 'https://...' }));
  rows.push(
    input('isi', tpl.fields.length ? 'Keterangan tambahan (opsional)' : 'Isi pengumuman', TextInputStyle.Paragraph, {
      required: tpl.fields.length === 0,
      max: 3500,
    })
  );

  const modal = new ModalBuilder()
    .setCustomId(`pengumuman:tpl:${jenis}:${channel.id}:${mention}:${warna}`)
    .setTitle(`Pengumuman ${tpl.label}`)
    .addComponents(...rows);
  return interaction.showModal(modal);
}

async function handleTemplateSubmit(interaction, jenis, channelId, mention, warna) {
  const tpl = TEMPLATES[jenis];
  const channel = interaction.guild.channels.cache.get(channelId);
  if (!tpl || !channel) return deny(interaction, 'Template atau channel tujuannya tidak ditemukan, coba ulang command-nya');

  const value = (id) => interaction.fields.getTextInputValue(id)?.trim() || '';
  const link = tpl.link ? value('link') : '';
  if (link && !isHttpUrl(link)) return deny(interaction, 'Link harus diawali https://');

  const embed = buildAnnouncementEmbed({
    judul: `${tpl.icon} ${value('judul')}`,
    pesan: value('isi'),
    guild: interaction.guild,
    color: ANNOUNCE_COLORS[warna] ?? ANNOUNCE_COLORS[tpl.color],
    fields: tpl.fields.map(([id, name]) => ({ name, value: value(id), inline: true })),
  });
  return showPreview(interaction, { embed, rows: link ? [linkRow('Buka link', link)] : [], channel, mention });
}

/* ---------------------- polling (poll native Discord) ---------------------- */

async function handlePolling(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const pertanyaan = interaction.options.getString('pertanyaan');
  const channel = interaction.options.getChannel('channel') || interaction.channel;
  const durasiJam = interaction.options.getInteger('durasi_jam') ?? 24;
  const multiPilih = interaction.options.getBoolean('multi_pilih') ?? false;
  const tagEveryone = interaction.options.getBoolean('tag_everyone') ?? false;

  const opsiList = Array.from({ length: 10 }, (_, i) => interaction.options.getString(`opsi${i + 1}`)).filter((v) =>
    Boolean(v && v.trim())
  );

  if (opsiList.length < 2) {
    return interaction.editReply('❌ Polling butuh minimal 2 opsi jawaban');
  }

  if (!channel.isTextBased()) {
    return interaction.editReply('❌ Channel yang dipilih bukan text channel');
  }

  const answers = opsiList.map((text, i) => ({
    text,
    emoji: ANNOUNCEMENT.pollDefaultEmojis[i],
  }));

  // Timer, hasil live, ganti suara, dan rekap akhir diurus Discord, jadi tetap jalan walau bot restart.
  // Tombol tutup cuma menyimpan ID pembuat di customId, jadi juga tidak butuh state.
  const closeRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`pengumuman:pollclose:${interaction.user.id}`)
      .setLabel('Tutup polling')
      .setEmoji('🔒')
      .setStyle(ButtonStyle.Danger)
  );

  try {
    await channel.send(
      withFooter({
        content: tagEveryone ? '@everyone' : undefined,
        allowedMentions: tagEveryone ? { parse: ['everyone'] } : { parse: [] },
        poll: {
          question: { text: pertanyaan },
          answers,
          duration: durasiJam,
          allowMultiselect: multiPilih,
        },
        components: [closeRow],
      })
    );
  } catch (err) {
    return interaction.editReply(`❌ Gagal membuat polling: ${err.message}`);
  }

  return interaction.editReply({
    embeds: [
      makeEmbed({
        color: COLORS.success,
        description: `✅ Polling sudah dikirim ke ${channel}${tagEveryone ? ' (dengan tag @everyone)' : ''}`,
      }),
    ],
  });
}

async function handlePollClose(interaction, creatorId) {
  if (interaction.user.id !== creatorId && !isAdmin(interaction.member)) {
    return deny(interaction, 'Cuma pembuat polling atau admin yang bisa menutup polling ini');
  }

  // Kalau payload interaksi tidak membawa data poll, ambil ulang pesannya supaya status polling tidak salah baca
  const poll = interaction.message.poll ?? (await interaction.message.fetch().catch(() => null))?.poll;
  const closedRows = disableComponents(interaction.message.components);
  const alreadyOver = !poll || poll.resultsFinalized || (poll.expiresTimestamp && poll.expiresTimestamp <= Date.now());

  if (!alreadyOver) await poll.end(); // Discord otomatis memposting rekap hasil akhirnya
  await interaction.update({ components: closedRows });
  if (alreadyOver) {
    await interaction.followUp({ content: 'Polling ini memang sudah selesai', flags: MessageFlags.Ephemeral });
  }
}
