const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { COLORS } = require('../../config/messages');
const mod = require('../../utils/moderation');

const MAX_TIMEOUT_MS = 28 * 86_400_000; // batas timeout Discord

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('mute')
    .setDescription('Timeout member pakai fitur bawaan Discord (maks 28 hari)')
    .addUserOption((o) => o.setName('user').setDescription('Member yang mau di-mute').setRequired(true))
    .addStringOption((o) =>
      o.setName('durasi').setDescription('Contoh: 10m, 2h, 1d, 1h30m').setRequired(true).setMaxLength(20)
    )
    .addStringOption(mod.reasonOption),

  async execute(interaction) {
    const missing = mod.botMissing(interaction, [PermissionFlagsBits.ModerateMembers]);
    if (missing) return mod.deny(interaction, missing);

    const target = await mod.fetchMember(interaction);
    if (!target) return mod.deny(interaction, 'Member itu tidak ada di server ini');

    const ms = mod.parseDuration(interaction.options.getString('durasi'));
    if (!ms) return mod.deny(interaction, 'Format durasinya tidak dikenali. Contoh yang benar: 10m, 2h, 1d, 1h30m');
    if (ms > MAX_TIMEOUT_MS) return mod.deny(interaction, 'Durasi maksimal 28 hari, itu batas dari Discord');

    const problem = mod.targetProblem(interaction, target);
    if (problem) return mod.deny(interaction, problem);
    if (target.permissions.has(PermissionFlagsBits.Administrator)) {
      return mod.deny(interaction, 'Member dengan permission Administrator tidak bisa di-timeout, Discord menolaknya');
    }

    const reason = mod.getReason(interaction);
    await target.timeout(ms, mod.auditReason(interaction, reason));

    const embed = mod.actionEmbed({
      interaction,
      title: '🔇 Member di-mute',
      color: COLORS.warning,
      target: target.user,
      reason,
      duration: mod.formatDuration(ms),
    });
    await interaction.reply({ embeds: [embed] });
    await mod.sendModLog(interaction.guild, embed);
  },
};
