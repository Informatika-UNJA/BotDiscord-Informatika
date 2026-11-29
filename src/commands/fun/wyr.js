const { SlashCommandBuilder, ButtonStyle } = require('discord.js');
const FUN = require('../../config/fun');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const { pickRandom, button, row, expiredReply, armTimer } = require('../../utils/games');

const VOTE_MS = 60_000;
const games = new Map();

function bar(count, total) {
  const pct = total ? Math.round((count / total) * 100) : 0;
  const filled = Math.round(pct / 10);
  return `${'▰'.repeat(filled)}${'▱'.repeat(10 - filled)} ${pct}% (${count})`;
}

function view(id, game, finished = false) {
  const counts = [0, 0];
  for (const choice of game.votes.values()) counts[choice] += 1;
  const total = counts[0] + counts[1];
  let status = `-# Voting ditutup <t:${Math.floor(game.endsAt / 1000)}:R>`;
  if (finished) {
    status = total === 0 ? 'Tidak ada yang memilih 😶' : counts[0] === counts[1] ? '⚖️ Hasilnya seri' : `🏆 Mayoritas pilih **${counts[0] > counts[1] ? 'A' : 'B'}**`;
  }
  return {
    embeds: [
      makeEmbed({
        color: finished ? COLORS.success : COLORS.primary,
        title: '🤔 Lebih pilih mana?',
        description: `🅰️ ${game.pair[0]}\n${bar(counts[0], total)}\n\n🅱️ ${game.pair[1]}\n${bar(counts[1], total)}\n\n${status}`,
      }),
    ],
    components: [
      row(
        button(`wyr:vote:${id}:0`, 'Pilih A', ButtonStyle.Primary, '🅰️').setDisabled(finished),
        button(`wyr:vote:${id}:1`, 'Pilih B', ButtonStyle.Primary, '🅱️').setDisabled(finished)
      ),
    ],
  };
}

module.exports = {
  cooldown: 10,
  data: new SlashCommandBuilder().setName('wyr').setDescription('Would you rather: semua orang bisa ikut voting selama 1 menit'),

  async execute(interaction) {
    const id = interaction.id;
    const game = { pair: pickRandom(FUN.wyr), votes: new Map(), endsAt: Date.now() + VOTE_MS, last: interaction };
    games.set(id, game);
    await interaction.reply(view(id, game));
    armTimer(game, VOTE_MS, () => {
      if (!games.delete(id)) return;
      game.last.editReply(view(id, game, true)).catch(() => {});
    });
  },

  handleComponent(interaction) {
    const [, , id, choice] = interaction.customId.split(':');
    const game = games.get(id);
    if (!game) return expiredReply(interaction, 'wyr');
    game.votes.set(interaction.user.id, Number(choice)); // satu orang satu suara, boleh ganti
    game.last = interaction;
    return interaction.update(view(id, game));
  },
};
