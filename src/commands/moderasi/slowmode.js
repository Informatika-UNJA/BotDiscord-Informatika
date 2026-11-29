const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { COLORS } = require('../../config/messages');
const mod = require('../../utils/moderation');

const MAX_SECONDS = 21_600; // 6 jam, batas Discord

/** "off"/"0" -> 0, "10s"/"5m"/"1h" -> detik, format salah -> null */
function parseSlowmode(raw) {
  const text = String(raw ?? '').trim().toLowerCase();
  if (['0', 'off', 'mati'].includes(text)) return 0;
  const ms = mod.parseDuration(text);
  return ms ? Math.round(ms / 1000) : null;
}

module.exports = {
  adminOnly: true,
  helpers: { parseSlowmode },
  data: new SlashCommandBuilder()
    .setName('slowmode')
    .setDescription('Atur jeda kirim pesan di channel (0 atau off untuk mematikan)')
    .addStringOption((o) =>
      o.setName('durasi').setDescription('Contoh: 10s, 5m, 1h. Ketik 0 atau off untuk mematikan').setRequired(true).setMaxLength(20)
    )
    .addChannelOption((o) =>
      o.setName('channel').setDescription('Channel tujuan (default: channel ini)').addChannelTypes(ChannelType.GuildText)
    )
    .addStringOption(mod.reasonOption),

  async execute(interaction) {
    const channel = interaction.options.getChannel('channel') || interaction.channel;
    const missing = mod.botMissing(interaction, [PermissionFlagsBits.ManageChannels], channel);
    if (missing) return mod.deny(interaction, missing);

    const seconds = parseSlowmode(interaction.options.getString('durasi'));
    if (seconds === null) return mod.deny(interaction, 'Format durasinya tidak dikenali. Contoh: 10s, 5m, 1h, atau off');
    if (seconds > MAX_SECONDS) return mod.deny(interaction, 'Slowmode maksimal 6 jam, itu batas dari Discord');

    const reason = mod.getReason(interaction);
    await channel.setRateLimitPerUser(seconds, mod.auditReason(interaction, reason));

    const embed = mod.actionEmbed({
      interaction,
      title: seconds ? '🐢 Slowmode aktif' : '🐇 Slowmode dimatikan',
      color: COLORS.info,
      target: channel,
      reason,
      duration: seconds ? mod.formatDuration(seconds * 1000) : null,
    });
    await interaction.reply({ embeds: [embed] });
    await mod.sendModLog(interaction.guild, embed);
  },
};
