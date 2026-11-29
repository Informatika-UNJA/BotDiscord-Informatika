const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const { setStatusMode } = require('../../utils/presence');

const LABELS = { online: '🟢 Online', idle: '🌙 Idle', dnd: '⛔ Do Not Disturb' };

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('status')
    .setDescription('Ganti mode status bot: Online, Idle, atau Do Not Disturb')
    .addStringOption((o) =>
      o
        .setName('mode')
        .setDescription('Mode yang dipakai')
        .setRequired(true)
        .addChoices(
          { name: 'Online', value: 'online' },
          { name: 'Idle', value: 'idle' },
          { name: 'Do Not Disturb', value: 'dnd' }
        )
    ),

  async execute(interaction) {
    const mode = interaction.options.getString('mode');
    setStatusMode(interaction.client, mode);
    return interaction.reply({
      embeds: [
        makeEmbed({
          color: COLORS.success,
          description: `Status bot sekarang ${LABELS[mode]}. Mode ini tetap dipakai walau bot restart, teks statusnya tetap berganti seperti biasa`,
        }),
      ],
      flags: MessageFlags.Ephemeral,
    });
  },
};
