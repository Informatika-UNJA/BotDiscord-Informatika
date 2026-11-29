const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, MessageFlags } = require('discord.js');
const { COLORS } = require('../config/messages');
const { makeEmbed } = require('./embeds');

// State game disimpan di memori. Kalau bot restart, tombol game lama dijawab sopan lewat expiredReply.

const pickRandom = (list) => list[Math.floor(Math.random() * list.length)];

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function button(customId, label, style = ButtonStyle.Secondary, emoji) {
  const b = new ButtonBuilder().setCustomId(customId).setStyle(style);
  if (label) b.setLabel(label);
  if (emoji) b.setEmoji(emoji);
  return b;
}

const row = (...buttons) => new ActionRowBuilder().addComponents(...buttons);

function expiredReply(interaction, command) {
  return interaction.reply({
    content: `Game ini sudah selesai atau bot sempat restart. Mulai lagi pakai /${command} ya`,
    flags: MessageFlags.Ephemeral,
  });
}

function notYourGame(interaction, command) {
  return interaction.reply({ content: `Ini bukan giliran atau game kamu. Mau main? Pakai /${command}`, flags: MessageFlags.Ephemeral });
}

/** Pasang ulang timer game. Timeout memakai interaksi terakhir supaya token-nya (15 menit) masih berlaku. */
function armTimer(game, ms, onExpire) {
  clearTimeout(game.timer);
  game.timer = setTimeout(onExpire, ms);
}

/* ---------------------- kuis 4 pilihan (/trivia, /tebakoutput) ---------------------- */

const LETTERS = ['A', 'B', 'C', 'D'];
const QUIZ_MS = 20_000;
const quizzes = new Map();

function quizRows(command, id, order, chosen = null) {
  const done = chosen !== null;
  return [
    row(
      ...order.map((o, i) => {
        let style = ButtonStyle.Primary;
        if (done) style = o.correct ? ButtonStyle.Success : i === chosen ? ButtonStyle.Danger : ButtonStyle.Secondary;
        return button(`${command}:ans:${id}:${i}`, LETTERS[i], style).setDisabled(done);
      })
    ),
  ];
}

async function startQuiz(interaction, { command, title, question, options, answer, color = COLORS.primary }) {
  const id = interaction.id;
  const order = shuffle(options.map((text, i) => ({ text, correct: i === answer })));
  const embed = makeEmbed({
    color,
    title,
    description: `${question}\n\n${order.map((o, i) => `**${LETTERS[i]}.** ${o.text}`).join('\n')}\n\n-# Jawab dalam ${QUIZ_MS / 1000} detik`,
  });
  await interaction.reply({ embeds: [embed], components: quizRows(command, id, order) });

  const game = { command, userId: interaction.user.id, order, embed, last: interaction };
  quizzes.set(id, game);
  armTimer(game, QUIZ_MS, () => {
    if (!quizzes.delete(id)) return;
    const answerText = order.find((o) => o.correct).text;
    const timedOut = EmbedBuilder.from(embed)
      .setColor(COLORS.warning)
      .addFields({ name: '⏰ Waktu habis', value: `Jawabannya: **${answerText}**` });
    game.last.editReply({ embeds: [timedOut], components: quizRows(command, id, order, -1) }).catch(() => {});
  });
}

function handleQuizAnswer(interaction, command) {
  const [, , id, raw] = interaction.customId.split(':');
  const game = quizzes.get(id);
  if (!game) return expiredReply(interaction, command);
  if (interaction.user.id !== game.userId) return notYourGame(interaction, command);

  clearTimeout(game.timer);
  quizzes.delete(id);
  const chosen = Number(raw);
  const correct = Boolean(game.order[chosen]?.correct);
  const answerText = game.order.find((o) => o.correct).text;
  const embed = EmbedBuilder.from(game.embed)
    .setColor(correct ? COLORS.success : COLORS.danger)
    .addFields({ name: correct ? '✅ Benar!' : '❌ Kurang tepat', value: `Jawabannya: **${answerText}**` });
  return interaction.update({ embeds: [embed], components: quizRows(command, id, game.order, chosen) });
}

module.exports = {
  pickRandom,
  shuffle,
  button,
  row,
  expiredReply,
  notYourGame,
  armTimer,
  startQuiz,
  handleQuizAnswer,
};
