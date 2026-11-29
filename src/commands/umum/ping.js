const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { COLORS } = require('../../config/messages');

module.exports = {
  adminOnly: false,
  data: new SlashCommandBuilder().setName('ping').setDescription('Cek bot masih hidup dan seberapa cepat responsnya'),

  async execute(interaction) {
    const sent = await interaction.reply({ content: '🏓 Bentar, lagi ngukur...', fetchReply: true });
    const latency = sent.createdTimestamp - interaction.createdTimestamp;

    const embed = new EmbedBuilder()
      .setColor(COLORS.primary)
      .setTitle('🏓 Pong!')
      .addFields(
        { name: 'Latensi pesan', value: `${latency}ms`, inline: true },
        { name: 'Latensi API', value: `${Math.round(interaction.client.ws.ping)}ms`, inline: true }
      )
      .setTimestamp();

    return interaction.editReply({ content: null, embeds: [embed] });
  },
};
