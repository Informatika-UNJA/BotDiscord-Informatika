const { SlashCommandBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const { button, row, expiredReply, notYourGame, armTimer } = require('../../utils/games');

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];
const MARK = { X: '❌', O: '⭕' };
const MOVE_MS = 60_000;
const games = new Map();

/** 'X' / 'O' kalau ada pemenang, 'draw' kalau papan penuh, null kalau masih jalan */
function ticTacToeWinner(board) {
  for (const [a, b, c] of LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return board.every(Boolean) ? 'draw' : null;
}

function boardRows(id, board, finished) {
  return [0, 1, 2].map((r) =>
    row(
      ...[0, 1, 2].map((c) => {
        const i = r * 3 + c;
        const b = button(`tictactoe:move:${id}:${i}`, board[i] ? null : '·', ButtonStyle.Secondary, board[i] ? MARK[board[i]] : null);
        return b.setDisabled(finished || Boolean(board[i]));
      })
    )
  );
}

function boardView(id, game, status, finished = false, color = COLORS.primary) {
  return {
    content: null,
    embeds: [makeEmbed({ color, title: '❌⭕ Tic Tac Toe', description: `${MARK.X} ${game.players[0]} vs ${MARK.O} ${game.players[1]}\n\n${status}` })],
    components: boardRows(id, game.board, finished),
  };
}

module.exports = {
  cooldown: 10,
  helpers: { ticTacToeWinner },
  data: new SlashCommandBuilder()
    .setName('tictactoe')
    .setDescription('Tantang member main tic tac toe')
    .addUserOption((o) => o.setName('lawan').setDescription('Member yang ditantang').setRequired(true)),

  async execute(interaction) {
    const opponent = interaction.options.getUser('lawan');
    if (opponent.bot) return interaction.reply({ content: 'Bot tidak bisa diajak main tic tac toe', flags: MessageFlags.Ephemeral });
    if (opponent.id === interaction.user.id) {
      return interaction.reply({ content: 'Ajak orang lain dong, jangan diri sendiri', flags: MessageFlags.Ephemeral });
    }

    const id = interaction.id;
    const game = { players: [interaction.user, opponent], board: Array(9).fill(null), turn: 0, started: false, last: interaction };
    games.set(id, game);
    await interaction.reply({
      content: `${opponent}`,
      allowedMentions: { users: [opponent.id] },
      embeds: [makeEmbed({ color: COLORS.primary, title: '❌⭕ Tantangan Tic Tac Toe', description: `${interaction.user} menantang ${opponent}. Berani?` })],
      components: [row(button(`tictactoe:accept:${id}`, 'Terima', ButtonStyle.Success), button(`tictactoe:decline:${id}`, 'Tolak', ButtonStyle.Danger))],
    });
    armTimer(game, MOVE_MS, () => expire(id, 'Tantangannya tidak dijawab, game dibatalkan'));
  },

  handleComponent(interaction) {
    const [, action, id, cell] = interaction.customId.split(':');
    const game = games.get(id);
    if (!game) return expiredReply(interaction, 'tictactoe');
    const [p1, p2] = game.players;

    if (action === 'accept' || action === 'decline') {
      if (interaction.user.id !== p2.id) return notYourGame(interaction, 'tictactoe');
      game.last = interaction;
      if (action === 'decline') {
        clearTimeout(game.timer);
        games.delete(id);
        return interaction.update({ content: null, embeds: [makeEmbed({ color: COLORS.leave, description: `${p2} menolak tantangan ${p1}` })], components: [] });
      }
      game.started = true;
      armTimer(game, MOVE_MS, () => expire(id, `Waktu habis, ${game.players[game.turn]} kelamaan mikir`));
      return interaction.update(boardView(id, game, `Giliran ${p1}`));
    }

    if (action === 'move' && game.started) {
      if (![p1.id, p2.id].includes(interaction.user.id)) return notYourGame(interaction, 'tictactoe');
      if (interaction.user.id !== game.players[game.turn].id) {
        return interaction.reply({ content: 'Sabar, sekarang giliran lawanmu', flags: MessageFlags.Ephemeral });
      }
      const i = Number(cell);
      if (game.board[i]) return interaction.reply({ content: 'Kotak itu sudah terisi', flags: MessageFlags.Ephemeral });

      game.board[i] = game.turn === 0 ? 'X' : 'O';
      game.last = interaction;
      const winner = ticTacToeWinner(game.board);
      if (winner) {
        clearTimeout(game.timer);
        games.delete(id);
        const status = winner === 'draw' ? 'Seri! Papannya penuh' : `🏆 ${game.players[game.turn]} menang`;
        return interaction.update(boardView(id, game, status, true, COLORS.success));
      }
      game.turn = 1 - game.turn;
      armTimer(game, MOVE_MS, () => expire(id, `Waktu habis, ${game.players[game.turn]} kelamaan mikir`));
      return interaction.update(boardView(id, game, `Giliran ${game.players[game.turn]}`));
    }

    return expiredReply(interaction, 'tictactoe');
  },
};

function expire(id, text) {
  const game = games.get(id);
  if (!game) return;
  games.delete(id);
  const view = game.started
    ? boardView(id, game, `⏰ ${text}`, true, COLORS.warning)
    : { content: null, embeds: [makeEmbed({ color: COLORS.warning, description: `⏰ ${text}` })], components: [] };
  game.last.editReply(view).catch(() => {});
}
