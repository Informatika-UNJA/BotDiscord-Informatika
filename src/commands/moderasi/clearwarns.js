const { SlashCommandBuilder } = require('discord.js');
const { COLORS } = require('../../config/messages');
const { warningsRepo } = require('../../database/repositories');
const mod = require('../../utils/moderation');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('clearwarns')
    .setDescription('Hapus semua peringatan seorang user')
    .addUserOption((o) => o.setName('user').setDescription('User yang peringatannya mau dihapus').setRequired(true))
    .addStringOption(mod.reasonOption),

  async execute(interaction) {
    const user = interaction.options.getUser('user');
    const removed = warningsRepo.clear(interaction.guildId, user.id);
    if (removed === 0) return mod.deny(interaction, 'User itu memang belum punya peringatan');

    const embed = mod
      .actionEmbed({
        interaction,
        title: '🧽 Peringatan dihapus',
        color: COLORS.success,
        target: user,
        reason: mod.getReason(interaction),
      })
      .addFields({ name: 'Jumlah dihapus', value: `${removed}`, inline: true });
    await interaction.reply({ embeds: [embed] });
    await mod.sendModLog(interaction.guild, embed);
  },
};
