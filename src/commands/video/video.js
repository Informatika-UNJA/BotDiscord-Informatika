const path = require('node:path');
const { SlashCommandBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, MessageFlags } = require('discord.js');
const config = require('../../config/config');
const { COLORS } = require('../../config/messages');
const { makeEmbed, truncate } = require('../../utils/embeds');
const { formatDuration } = require('../../utils/moderation');
const { validateVideoUrl, withVideo, createLimiter } = require('../../utils/video');
const logger = require('../../utils/logger');

const { video: cfg } = config;
const limiter = createLimiter(cfg.maxConcurrent);
// Token interaksi cuma berlaku 15 menit, jadi antrean dibatasi supaya giliran terakhir masih sempat dibalas
const MAX_WAITING = 2;
// Batas upload default menurut dokumentasi Discord, dipakai kalau interaksi tidak membawa attachment_size_limit
const DEFAULT_UPLOAD_LIMIT = 20 * 1024 * 1024;

const mb = (bytes) => `${Math.floor(bytes / 1024 / 1024)} MB`;

const ERRORS = {
  invalid: 'Link-nya tidak valid. Pastikan diawali https:// dan dari TikTok, YouTube, atau Instagram',
  unsupported: 'Platform itu belum didukung. Yang bisa: TikTok, YouTube (termasuk Shorts), dan Instagram (Reels/post)',
  private: 'Videonya privat atau dibatasi (misalnya batasan umur), jadi tidak bisa diambil',
  blocked: 'Platformnya memblokir permintaan dari server bot atau minta login. Coba link lain atau coba lagi nanti',
  unavailable: 'Videonya tidak ditemukan atau sudah dihapus',
  too_long: () => `Videonya terlalu panjang. Maksimal ${formatDuration(cfg.maxDurationSeconds * 1000)}`,
  too_big: (limit) => `Videonya terlalu besar untuk server ini (batas ${mb(limit)}), bahkan di kualitas paling rendah yang tersedia`,
  missing_tool: 'Fitur video belum siap di server bot (yt-dlp belum terpasang). Kabari admin ya',
  timeout: 'Prosesnya kelamaan, jadi dihentikan. Coba video yang lebih pendek',
  queue_full: 'Antrean video lagi penuh, coba lagi sebentar lagi',
  failed: 'Videonya gagal diproses. Coba lagi nanti atau pakai link lain',
};

const errorText = (code, limit) => {
  const entry = ERRORS[code] ?? ERRORS.failed;
  return typeof entry === 'function' ? entry(limit) : entry;
};

const errorEmbed = (code, limit) => makeEmbed({ color: COLORS.danger, description: `❌ ${errorText(code, limit)}` });

module.exports = {
  cooldown: cfg.cooldownSeconds,
  data: new SlashCommandBuilder()
    .setName('video')
    .setDescription('Ubah link TikTok, YouTube, atau Instagram jadi video yang bisa ditonton di sini'),

  execute(interaction) {
    const input = new TextInputBuilder()
      .setCustomId('link')
      .setLabel('Link video')
      .setPlaceholder('https://vt.tiktok.com/... atau https://youtu.be/...')
      .setStyle(TextInputStyle.Short)
      .setMaxLength(500)
      .setRequired(true);
    const modal = new ModalBuilder()
      .setCustomId('video:modal')
      .setTitle('Ambil video')
      .addComponents(new ActionRowBuilder().addComponents(input));
    return interaction.showModal(modal);
  },

  async handleComponent(interaction) {
    if (interaction.customId !== 'video:modal') return;

    const target = validateVideoUrl(interaction.fields.getTextInputValue('link'));
    if (target.error) return interaction.reply({ embeds: [errorEmbed(target.error)], flags: MessageFlags.Ephemeral });
    if (limiter.pending >= MAX_WAITING) return interaction.reply({ embeds: [errorEmbed('queue_full')], flags: MessageFlags.Ephemeral });

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    // editReply dulu supaya followUp nanti jadi pesan baru yang publik, bukan mengedit pesan ephemeral ini
    const queued = limiter.active >= cfg.maxConcurrent;
    await interaction.editReply(queued ? '⏳ Masuk antrean, tunggu giliran ya' : `⏳ Lagi mengambil video dari ${target.platform}...`);

    const limit = interaction.attachmentSizeLimit || DEFAULT_UPLOAD_LIMIT;
    const result = await limiter.run(() => download(interaction, target, limit)).catch((err) => {
      logger.warn('/video gagal saat upload:', err.message);
      return { error: err.code === 40005 || err.status === 413 ? 'too_big' : 'failed' };
    });

    if (result.error) {
      if (result.detail) logger.warn(`/video gagal (${result.error}):`, result.detail);
      return interaction.editReply({ content: null, embeds: [errorEmbed(result.error, limit)] });
    }
    return interaction.editReply('✅ Videonya sudah dikirim di channel ini');
  },
};

function download(interaction, target, limit) {
  const options = { url: target.url, maxBytes: limit, maxDuration: cfg.maxDurationSeconds, bin: cfg.bin, timeoutMs: cfg.timeoutSeconds * 1000 };
  return withVideo(options, async (file) => {
    const embed = makeEmbed({
      color: COLORS.primary,
      title: truncate(file.title, 256),
      description: '-# Hak cipta tetap milik pembuat aslinya. Simpan untuk pribadi, jangan diunggah ulang tanpa izin',
    })
      .setURL(target.url)
      .addFields(
        { name: 'Sumber', value: truncate(`${target.platform}${file.uploader ? ` • ${file.uploader}` : ''}`, 1024), inline: true },
        { name: 'Diminta oleh', value: `${interaction.user}`, inline: true }
      );
    await interaction.followUp({
      embeds: [embed],
      files: [{ attachment: file.path, name: `video${path.extname(file.path) || '.mp4'}` }],
      allowedMentions: { parse: [] },
    });
  });
}
