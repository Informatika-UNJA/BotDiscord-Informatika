const { SlashCommandBuilder } = require('discord.js');
const FUN = require('../../config/fun');
const { COLORS } = require('../../config/messages');
const { pickRandom, startQuiz, handleQuizAnswer } = require('../../utils/games');

const LANG = { js: ['JavaScript', 'js'], py: ['Python', 'py'] };

module.exports = {
  cooldown: 5,
  data: new SlashCommandBuilder().setName('tebakoutput').setDescription('Kuis coding: tebak output potongan kode JavaScript atau Python'),

  execute(interaction) {
    const q = pickRandom(FUN.kode);
    const [name, fence] = LANG[q.lang];
    return startQuiz(interaction, {
      command: 'tebakoutput',
      title: `💻 Tebak output (${name})`,
      question: `Apa output kode ini?\n\`\`\`${fence}\n${q.code}\n\`\`\``,
      options: q.options.map((o) => `\`${o}\``),
      answer: q.answer,
      color: COLORS.info,
    });
  },

  handleComponent(interaction) {
    return handleQuizAnswer(interaction, 'tebakoutput');
  },
};
