const { SlashCommandBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const { pickRandom, button, row, expiredReply, notYourGame, armTimer } = require('../../utils/games');

const EMOJI = { batu: '✊', gunting: '✌️', kertas: '✋' };
const BEATS = { batu: 'gunting', gunting: 'kertas', kertas: 'batu' };
const WAIT_MS = 60_000;
const games = new Map();

/** 0 seri, 1 pemain a menang, 2 pemain b menang */
function rpsWinner(a, b) {
  if (a === b) return 0;
  return BEATS[a] === b ? 1 : 2;
}

const pickRow = (prefix, disabled = false) =>
  row(...Object.keys(EMOJI).map((c) => button(`${prefix}:${c}`, c[0].toUpperCase() + c.slice(1), ButtonStyle.Primary, EMOJI[c]).setDisabled(disabled)));

function resultText(nameA, a, nameB, b) {
  const winner = rpsWinner(a, b);
  const line = `${nameA} ${EMOJI[a]} vs ${EMOJI[b]} ${nameB}`;
  if (winner === 0) return `${line}\n\nSeri! Sama-sama pilih ${a}`;
  return `${line}\n\n🏆 ${winner === 1 ? nameA : nameB} menang`;
}

module.exports = {
  cooldown: 5,
  helpers: { rpsWinner },
  data: new SlashCommandBuilder()
    .setName('rps')
    .setDescription('Main batu gunting kertas lawan bot atau tantang member')
    .addUserOption((o) => o.setName('lawan').setDescription('Member yang ditantang. Kosongkan untuk lawan bot')),

  async execute(interaction) {
    const me = interaction.user;
    const opponent = interaction.options.getUser('lawan');

    if (!opponent || opponent.id === interaction.client.user.id) {
      return interaction.reply({
        embeds: [makeEmbed({ color: COLORS.primary, title: '✊✌️✋ Batu gunting kertas', description: `${me} lawan bot. Pilih senjatamu` })],
        components: [pickRow(`rps:bot:${me.id}`)],
      });
    }
    if (opponent.bot) return interaction.reply({ content: 'Bot lain tidak bisa diajak main', flags: MessageFlags.Ephemeral });
    if (opponent.id === me.id) return interaction.reply({ content: 'Ajak orang lain dong, jangan diri sendiri', flags: MessageFlags.Ephemeral });

    const id = interaction.id;
    const game = { a: me, b: opponent, picks: {}, last: interaction };
    games.set(id, game);
    await interaction.reply({
      content: `${opponent}`,
      allowedMentions: { users: [opponent.id] },
      embeds: [makeEmbed({ color: COLORS.primary, title: '✊✌️✋ Tantangan batu gunting kertas', description: `${me} menantang ${opponent}. Berani?` })],
      components: [row(button(`rps:accept:${id}`, 'Terima', ButtonStyle.Success), button(`rps:decline:${id}`, 'Tolak', ButtonStyle.Danger))],
    });
    armTimer(game, WAIT_MS, () => expire(id, 'Tantangannya tidak dijawab, game dibatalkan'));
  },

  async handleComponent(interaction) {
    const [, action, idOrUser, choice] = interaction.customId.split(':');

    if (action === 'bot') {
      if (interaction.user.id !== idOrUser) return notYourGame(interaction, 'rps');
      const botPick = pickRandom(Object.keys(EMOJI));
      return interaction.update({
        embeds: [makeEmbed({ color: COLORS.primary, title: '✊✌️✋ Batu gunting kertas', description: resultText(interaction.user.username, choice, 'Bot', botPick) })],
        components: [pickRow(`rps:bot:${idOrUser}`, true)],
      });
    }

    const game = games.get(idOrUser);
    if (!game) return expiredReply(interaction, 'rps');
    const isPlayer = [game.a.id, game.b.id].includes(interaction.user.id);

    if (action === 'accept' || action === 'decline') {
      if (interaction.user.id !== game.b.id) return notYourGame(interaction, 'rps');
      game.last = interaction;
      if (action === 'decline') {
        clearTimeout(game.timer);
        games.delete(idOrUser);
        return interaction.update({
          content: null,
          embeds: [makeEmbed({ color: COLORS.leave, description: `${game.b} menolak tantangan ${game.a}` })],
          components: [],
        });
      }
      armTimer(game, WAIT_MS, () => expire(idOrUser, 'Waktu habis, ada yang belum memilih'));
      return interaction.update({
        content: null,
        embeds: [makeEmbed({ color: COLORS.primary, title: '✊✌️✋ Batu gunting kertas', description: `${game.a} vs ${game.b}\nPilih sekarang. Pilihan kalian rahasia sampai dua-duanya memilih` })],
        components: [pickRow(`rps:pick:${idOrUser}`)],
      });
    }

    if (action === 'pick') {
      if (!isPlayer) return notYourGame(interaction, 'rps');
      if (game.picks[interaction.user.id]) {
        return interaction.reply({ content: 'Kamu sudah memilih, tunggu lawanmu', flags: MessageFlags.Ephemeral });
      }
      game.picks[interaction.user.id] = choice;
      if (!game.picks[game.a.id] || !game.picks[game.b.id]) {
        return interaction.reply({ content: `Pilihanmu ${EMOJI[choice]} sudah disimpan, tunggu lawanmu`, flags: MessageFlags.Ephemeral });
      }
      clearTimeout(game.timer);
      games.delete(idOrUser);
      return interaction.update({
        embeds: [
          makeEmbed({
            color: COLORS.success,
            title: '✊✌️✋ Hasil batu gunting kertas',
            description: resultText(game.a.username, game.picks[game.a.id], game.b.username, game.picks[game.b.id]),
          }),
        ],
        components: [pickRow(`rps:pick:${idOrUser}`, true)],
      });
    }
  },
};

function expire(id, text) {
  const game = games.get(id);
  if (!game) return;
  games.delete(id);
  game.last
    .editReply({ content: null, embeds: [makeEmbed({ color: COLORS.warning, description: `⏰ ${text}` })], components: [] })
    .catch(() => {});
}
