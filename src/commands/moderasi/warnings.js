const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { COLORS } = require('../../config/messages');
const { makeEmbed, truncate } = require('../../utils/embeds');
const { warningsRepo } = require('../../database/repositories');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('warnings')
    .setDescription('Lihat riwayat peringatan seorang user')
    .addUserOption((o) => o.setName('user').setDescription('User yang mau dicek').setRequired(true)),

  async execute(interaction) {
    const user = interaction.options.getUser('user');
    const total = warningsRepo.count(interaction.guildId, user.id);

    if (total === 0) {
      return interaction.reply({
        embeds: [makeEmbed({ color: COLORS.success, description: `${user} belum pernah dapat peringatan` })],
        flags: MessageFlags.Ephemeral,
      });
    }

    // created_at disimpan SQLite dalam UTC tanpa zona, jadi ditambah "Z" sebelum di-parse
    const lines = warningsRepo.list(interaction.guildId, user.id, 10).map((w) => {
      const unix = Math.floor(Date.parse(`${w.created_at.replace(' ', 'T')}Z`) / 1000);
      return `**#${w.id}** • <t:${unix}:R> • oleh <@${w.moderator_id}>\n${truncate(w.reason, 300)}`;
    });

    const embed = makeEmbed({
      color: COLORS.warning,
      title: `⚠️ Peringatan untuk ${user.username} (${total})`,
      description: `${lines.join('\n\n')}${total > 10 ? `\n\n-# Menampilkan 10 terbaru dari ${total}` : ''}`,
    });
    return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
