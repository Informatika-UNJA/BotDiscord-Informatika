const { SlashCommandBuilder } = require('discord.js');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const { warningsRepo } = require('../../database/repositories');
const mod = require('../../utils/moderation');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Beri peringatan tertulis ke member (tercatat di bot)')
    .addUserOption((o) => o.setName('user').setDescription('Member yang mau diperingatkan').setRequired(true))
    .addStringOption((o) => mod.reasonOption(o).setRequired(true)),

  async execute(interaction) {
    const target = await mod.fetchMember(interaction);
    if (!target) return mod.deny(interaction, 'Member itu tidak ada di server ini');

    const problem = mod.targetProblem(interaction, target);
    if (problem) return mod.deny(interaction, problem);

    const reason = mod.getReason(interaction);
    warningsRepo.add({ guildId: interaction.guildId, userId: target.id, moderatorId: interaction.user.id, reason });
    const total = warningsRepo.count(interaction.guildId, target.id);

    const dmSent = await mod.tryDM(target.user, {
      embeds: [
        makeEmbed({
          color: COLORS.warning,
          title: '⚠️ Kamu dapat peringatan',
          description: `Dari server **${interaction.guild.name}**\nAlasan: ${reason}\nTotal peringatanmu sekarang: **${total}**`,
        }),
      ],
    });

    const embed = mod
      .actionEmbed({ interaction, title: '⚠️ Peringatan diberikan', color: COLORS.warning, target: target.user, reason })
      .addFields(
        { name: 'Total peringatan', value: `${total}`, inline: true },
        { name: 'DM ke member', value: dmSent ? 'Terkirim' : 'Tidak terkirim', inline: true }
      );
    await interaction.reply({ embeds: [embed] });
    await mod.sendModLog(interaction.guild, embed);
  },
};
