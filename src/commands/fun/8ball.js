const { SlashCommandBuilder, ButtonStyle } = require('discord.js');
const FUN = require('../../config/fun');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const { pickRandom, button, row, notYourGame, expiredReply } = require('../../utils/games');

function view(userId, question) {
  return {
    embeds: [
      makeEmbed({ color: COLORS.primary, title: '🎱 Magic 8-Ball' }).addFields(
        { name: 'Pertanyaan', value: question },
        { name: 'Jawaban', value: pickRandom(FUN.eightBall) }
      ),
    ],
    components: [row(button(`8ball:again:${userId}`, 'Tanya lagi', ButtonStyle.Secondary, '🔁'))],
  };
}

module.exports = {
  cooldown: 5,
  data: new SlashCommandBuilder()
    .setName('8ball')
    .setDescription('Tanya apa saja, bola ajaib yang jawab')
    .addStringOption((o) => o.setName('pertanyaan').setDescription('Pertanyaanmu').setRequired(true).setMaxLength(200)),

  execute(interaction) {
    return interaction.reply(view(interaction.user.id, interaction.options.getString('pertanyaan')));
  },

  handleComponent(interaction) {
    const [, , userId] = interaction.customId.split(':');
    if (interaction.user.id !== userId) return notYourGame(interaction, '8ball');
    const question = interaction.message.embeds[0]?.fields?.[0]?.value;
    if (!question) return expiredReply(interaction, '8ball');
    return interaction.update(view(userId, question));
  },
};
