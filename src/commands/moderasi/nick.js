const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { COLORS } = require('../../config/messages');
const mod = require('../../utils/moderation');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('nick')
    .setDescription('Ganti atau reset nickname member')
    .addUserOption((o) => o.setName('user').setDescription('Member yang nickname-nya diganti').setRequired(true))
    .addStringOption((o) => o.setName('nama').setDescription('Nickname baru. Kosongkan untuk reset').setMaxLength(32))
    .addStringOption(mod.reasonOption),

  async execute(interaction) {
    const missing = mod.botMissing(interaction, [PermissionFlagsBits.ManageNicknames]);
    if (missing) return mod.deny(interaction, missing);

    const target = await mod.fetchMember(interaction);
    if (!target) return mod.deny(interaction, 'Member itu tidak ada di server ini');

    const problem = mod.targetProblem(interaction, target);
    if (problem) return mod.deny(interaction, problem);
    if (!target.manageable) return mod.deny(interaction, 'Bot tidak bisa mengubah nickname member itu, cek posisi role bot');

    const nama = interaction.options.getString('nama')?.trim() || null;
    const reason = mod.getReason(interaction);
    await target.setNickname(nama, mod.auditReason(interaction, reason));

    const embed = mod
      .actionEmbed({
        interaction,
        title: nama ? '✏️ Nickname diganti' : '✏️ Nickname direset',
        color: COLORS.info,
        target: target.user,
        reason,
      })
      .addFields({ name: 'Nickname sekarang', value: nama || target.user.username, inline: true });
    await interaction.reply({ embeds: [embed] });
    await mod.sendModLog(interaction.guild, embed);
  },
};
