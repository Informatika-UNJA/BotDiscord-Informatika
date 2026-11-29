const { SlashCommandBuilder, ButtonStyle } = require('discord.js');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const { pickRandom, button, row, notYourGame } = require('../../utils/games');

function view(userId, guess) {
  const result = pickRandom(['Angka', 'Gambar']);
  let description = `Koinnya jatuh di **${result}**`;
  if (guess) description += guess === result ? '\nTebakanmu benar 🎉' : '\nTebakanmu meleset, coba lagi';
  return {
    embeds: [makeEmbed({ color: COLORS.primary, title: '🪙 Lempar koin', description })],
    components: [row(button(`coinflip:again:${userId}:${guess || 'x'}`, 'Lempar lagi', ButtonStyle.Secondary, '🔁'))],
  };
}

module.exports = {
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName('coinflip')
    .setDescription('Lempar koin, boleh sambil menebak')
    .addStringOption((o) =>
      o
        .setName('tebakan')
        .setDescription('Tebak hasilnya (opsional)')
        .addChoices({ name: 'Angka', value: 'Angka' }, { name: 'Gambar', value: 'Gambar' })
    ),

  execute(interaction) {
    return interaction.reply(view(interaction.user.id, interaction.options.getString('tebakan')));
  },

  handleComponent(interaction) {
    const [, , userId, guess] = interaction.customId.split(':');
    if (interaction.user.id !== userId) return notYourGame(interaction, 'coinflip');
    return interaction.update(view(userId, guess === 'x' ? null : guess));
  },
};
