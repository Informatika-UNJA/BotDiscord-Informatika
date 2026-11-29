const { SlashCommandBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const { button, row, notYourGame } = require('../../utils/games');

/** "2d6" -> { count: 2, sides: 6 }. Maks 10 dadu, 2 sampai 100 sisi. */
function parseDice(input) {
  const match = /^(\d{0,2})d(\d{1,3})$/i.exec(String(input ?? '').trim());
  if (!match) return null;
  const count = match[1] === '' ? 1 : Number(match[1]);
  const sides = Number(match[2]);
  if (count < 1 || count > 10 || sides < 2 || sides > 100) return null;
  return { count, sides };
}

function view(userId, { count, sides }) {
  const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides));
  const total = rolls.reduce((a, b) => a + b, 0);
  const description = `${count}d${sides}: **${rolls.join(', ')}**${count > 1 ? `\nTotal: **${total}**` : ''}`;
  return {
    embeds: [makeEmbed({ color: COLORS.primary, title: '🎲 Lempar dadu', description })],
    components: [row(button(`roll:again:${userId}:${count}:${sides}`, 'Lempar lagi', ButtonStyle.Secondary, '🔁'))],
  };
}

module.exports = {
  cooldown: 3,
  helpers: { parseDice },
  data: new SlashCommandBuilder()
    .setName('roll')
    .setDescription('Lempar dadu, contoh 2d6 atau d20')
    .addStringOption((o) =>
      o.setName('dadu').setDescription('Format NdS, contoh 2d6 atau d20. Default 1d6').setMaxLength(6)
    ),

  execute(interaction) {
    const dice = parseDice(interaction.options.getString('dadu') ?? '1d6');
    if (!dice) {
      return interaction.reply({
        content: 'Formatnya NdS, contoh 2d6 atau d20. Maksimal 10 dadu dan 100 sisi',
        flags: MessageFlags.Ephemeral,
      });
    }
    return interaction.reply(view(interaction.user.id, dice));
  },

  handleComponent(interaction) {
    const [, , userId, count, sides] = interaction.customId.split(':');
    if (interaction.user.id !== userId) return notYourGame(interaction, 'roll');
    return interaction.update(view(userId, { count: Number(count), sides: Number(sides) }));
  },
};
