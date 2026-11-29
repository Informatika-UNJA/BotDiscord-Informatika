const { SlashCommandBuilder, ButtonStyle } = require('discord.js');
const FUN = require('../../config/fun');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const { pickRandom, button, row, notYourGame } = require('../../utils/games');

function view(userId) {
  const { pembuka, kejadian, penutup } = FUN.alasan;
  const text = `${pickRandom(pembuka)} ${pickRandom(kejadian)}, ${pickRandom(penutup)}`;
  return {
    embeds: [
      makeEmbed({
        color: COLORS.warning,
        title: '📝 Generator alasan telat kumpul tugas',
        description: `> ${text}\n\n-# Cuma bercanda ya, tugasnya tetap dikumpul tepat waktu 😄`,
      }),
    ],
    components: [row(button(`alasan:again:${userId}`, 'Alasan lain', ButtonStyle.Secondary, '🔁'))],
  };
}

module.exports = {
  cooldown: 3,
  data: new SlashCommandBuilder().setName('alasan').setDescription('Bikin alasan kocak kenapa telat kumpul tugas'),

  execute(interaction) {
    return interaction.reply(view(interaction.user.id));
  },

  handleComponent(interaction) {
    const [, , userId] = interaction.customId.split(':');
    if (interaction.user.id !== userId) return notYourGame(interaction, 'alasan');
    return interaction.update(view(userId));
  },
};
