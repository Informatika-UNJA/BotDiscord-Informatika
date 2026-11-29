const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { COLORS } = require('../../config/messages');
const mod = require('../../utils/moderation');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('unmute')
    .setDescription('Cabut timeout member sebelum waktunya habis')
    .addUserOption((o) => o.setName('user').setDescription('Member yang mau di-unmute').setRequired(true))
    .addStringOption(mod.reasonOption),

  async execute(interaction) {
    const missing = mod.botMissing(interaction, [PermissionFlagsBits.ModerateMembers]);
    if (missing) return mod.deny(interaction, missing);

    const target = await mod.fetchMember(interaction);
    if (!target) return mod.deny(interaction, 'Member itu tidak ada di server ini');

    const problem = mod.targetProblem(interaction, target);
    if (problem) return mod.deny(interaction, problem);
    if (!target.isCommunicationDisabled()) return mod.deny(interaction, 'Member itu sedang tidak di-mute');

    const reason = mod.getReason(interaction);
    await target.timeout(null, mod.auditReason(interaction, reason));

    const embed = mod.actionEmbed({ interaction, title: '🔊 Mute dicabut', color: COLORS.success, target: target.user, reason });
    await interaction.reply({ embeds: [embed] });
    await mod.sendModLog(interaction.guild, embed);
  },
};
