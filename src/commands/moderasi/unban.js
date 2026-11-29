const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { COLORS } = require('../../config/messages');
const mod = require('../../utils/moderation');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Cabut ban user pakai ID-nya')
    .addStringOption((o) =>
      o
        .setName('user_id')
        .setDescription('ID user (klik kanan user > Copy User ID)')
        .setRequired(true)
        .setMinLength(17)
        .setMaxLength(20)
    )
    .addStringOption(mod.reasonOption),

  async execute(interaction) {
    const missing = mod.botMissing(interaction, [PermissionFlagsBits.BanMembers]);
    if (missing) return mod.deny(interaction, missing);

    const id = interaction.options.getString('user_id').trim();
    if (!/^\d{17,20}$/.test(id)) return mod.deny(interaction, 'ID user tidak valid. Isinya harus angka semua, 17 sampai 20 digit');

    const ban = await interaction.guild.bans.fetch(id).catch(() => null);
    if (!ban) return mod.deny(interaction, 'User dengan ID itu tidak sedang di-ban');

    const reason = mod.getReason(interaction);
    await interaction.guild.members.unban(id, mod.auditReason(interaction, reason));

    const embed = mod.actionEmbed({ interaction, title: '🕊️ Ban dicabut', color: COLORS.success, target: ban.user, reason });
    await interaction.reply({ embeds: [embed] });
    await mod.sendModLog(interaction.guild, embed);
  },
};
