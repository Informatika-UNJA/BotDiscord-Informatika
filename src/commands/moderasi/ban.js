const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const mod = require('../../utils/moderation');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban user dari server (tetap bisa walau user-nya sudah keluar)')
    .addUserOption((o) => o.setName('user').setDescription('User yang mau di-ban').setRequired(true))
    .addStringOption(mod.reasonOption)
    .addIntegerOption((o) =>
      o
        .setName('hapus_pesan')
        .setDescription('Hapus pesan user ini dari rentang waktu terakhir')
        .addChoices(
          { name: 'Tidak usah', value: 0 },
          { name: '1 jam terakhir', value: 3_600 },
          { name: '1 hari terakhir', value: 86_400 },
          { name: '7 hari terakhir', value: 604_800 }
        )
    ),

  async execute(interaction) {
    const missing = mod.botMissing(interaction, [PermissionFlagsBits.BanMembers]);
    if (missing) return mod.deny(interaction, missing);

    const user = interaction.options.getUser('user');
    const target = await interaction.guild.members.fetch(user.id).catch(() => null);

    if (target) {
      const problem = mod.targetProblem(interaction, target);
      if (problem) return mod.deny(interaction, problem);
      if (!target.bannable) return mod.deny(interaction, 'Bot tidak bisa mem-ban member itu, cek posisi role bot');
    }
    if (await interaction.guild.bans.fetch(user.id).catch(() => null)) {
      return mod.deny(interaction, 'User itu sudah di-ban');
    }

    const reason = mod.getReason(interaction);
    const gif = mod.pickGif('ban');

    // DM dulu, karena setelah di-ban bot sudah tidak satu server dengan user itu
    const dmSent = target
      ? await mod.tryDM(user, {
          embeds: [
            makeEmbed({
              color: COLORS.danger,
              title: '🔨 You are banned!',
              description: `Kamu di-ban dari **${interaction.guild.name}**\nAlasan: ${reason}`,
            }).setImage(gif),
          ],
        })
      : false;

    await interaction.guild.members.ban(user.id, {
      reason: mod.auditReason(interaction, reason),
      deleteMessageSeconds: interaction.options.getInteger('hapus_pesan') ?? 0,
    });

    const embed = mod
      .actionEmbed({
        interaction,
        title: '🔨 You are banned!',
        color: COLORS.danger,
        target: user,
        reason,
        description: `${user} kena ban hammer. Sampai jumpa di lain kesempatan`,
      })
      .addFields({ name: 'DM ke user', value: dmSent ? 'Terkirim' : 'Tidak terkirim' })
      .setImage(gif);
    await interaction.reply({ embeds: [embed] });
    await mod.sendModLog(interaction.guild, embed);
  },
};
