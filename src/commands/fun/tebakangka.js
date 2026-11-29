const { SlashCommandBuilder, ButtonStyle, MessageFlags, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const { button, row, expiredReply, notYourGame, armTimer } = require('../../utils/games');

const MAX_TRIES = 7;
const IDLE_MS = 120_000;
const games = new Map();

function view(id, game, status, finished = false, color = COLORS.primary) {
  const history = game.history.length ? `\n\n${game.history.join('\n')}` : '';
  return {
    embeds: [
      makeEmbed({
        color,
        title: '🔢 Tebak angka',
        description: `Aku sudah pilih angka 1 sampai 100. Kamu punya ${MAX_TRIES} kesempatan${history}\n\n${status}`,
      }),
    ],
    components: [
      row(
        button(`tebakangka:open:${id}`, 'Tebak', ButtonStyle.Primary, '🎯').setDisabled(finished),
        button(`tebakangka:quit:${id}`, 'Menyerah', ButtonStyle.Secondary).setDisabled(finished)
      ),
    ],
  };
}

function finish(id, game, interaction, status, color) {
  clearTimeout(game.timer);
  games.delete(id);
  return interaction.update(view(id, game, status, true, color));
}

module.exports = {
  cooldown: 5,
  data: new SlashCommandBuilder().setName('tebakangka').setDescription('Tebak angka 1 sampai 100 dalam 7 kesempatan'),

  async execute(interaction) {
    const id = interaction.id;
    const game = { userId: interaction.user.id, secret: 1 + Math.floor(Math.random() * 100), history: [], last: interaction };
    games.set(id, game);
    await interaction.reply(view(id, game, `Sisa kesempatan: ${MAX_TRIES}`));
    armTimer(game, IDLE_MS, () => expire(id));
  },

  handleComponent(interaction) {
    const [, action, id] = interaction.customId.split(':');
    const game = games.get(id);
    if (!game) return expiredReply(interaction, 'tebakangka');
    if (interaction.user.id !== game.userId) return notYourGame(interaction, 'tebakangka');

    if (action === 'open') {
      const input = new TextInputBuilder()
        .setCustomId('angka')
        .setLabel('Angka tebakanmu (1 sampai 100)')
        .setStyle(TextInputStyle.Short)
        .setMinLength(1)
        .setMaxLength(3)
        .setRequired(true);
      return interaction.showModal(new ModalBuilder().setCustomId(`tebakangka:modal:${id}`).setTitle('Tebak angka').addComponents(row(input)));
    }

    if (action === 'quit') return finish(id, game, interaction, `🏳️ Kamu menyerah. Angkanya **${game.secret}**`, COLORS.leave);

    if (action === 'modal') {
      const guess = Number(interaction.fields.getTextInputValue('angka').trim());
      if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
        return interaction.reply({ content: 'Masukkan angka bulat dari 1 sampai 100', flags: MessageFlags.Ephemeral });
      }
      game.last = interaction;
      if (guess === game.secret) {
        return finish(id, game, interaction, `🎉 Benar! Angkanya **${game.secret}**, ketemu di percobaan ke-${game.history.length + 1}`, COLORS.success);
      }
      game.history.push(`${guess} ${guess > game.secret ? 'terlalu besar ⬇️' : 'terlalu kecil ⬆️'}`);
      const left = MAX_TRIES - game.history.length;
      if (left === 0) return finish(id, game, interaction, `😵 Kesempatan habis. Angkanya **${game.secret}**`, COLORS.danger);
      armTimer(game, IDLE_MS, () => expire(id));
      return interaction.update(view(id, game, `Sisa kesempatan: ${left}`));
    }
  },
};

function expire(id) {
  const game = games.get(id);
  if (!game) return;
  games.delete(id);
  game.last.editReply(view(id, game, `⏰ Kelamaan nih, game ditutup. Angkanya **${game.secret}**`, true, COLORS.warning)).catch(() => {});
}
