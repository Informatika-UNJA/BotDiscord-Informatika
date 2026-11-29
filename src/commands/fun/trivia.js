const { SlashCommandBuilder } = require('discord.js');
const FUN = require('../../config/fun');
const { pickRandom, startQuiz, handleQuizAnswer } = require('../../utils/games');

module.exports = {
  cooldown: 5,
  data: new SlashCommandBuilder().setName('trivia').setDescription('Kuis pengetahuan umum dan teknologi, 4 pilihan'),

  execute(interaction) {
    const q = pickRandom(FUN.trivia);
    return startQuiz(interaction, { command: 'trivia', title: '🧠 Trivia', question: `**${q.question}**`, options: q.options, answer: q.answer });
  },

  handleComponent(interaction) {
    return handleQuizAnswer(interaction, 'trivia');
  },
};
