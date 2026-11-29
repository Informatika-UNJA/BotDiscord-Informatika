const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const mod = require('../../utils/moderation');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Keluarkan member dari server (masih bisa join lagi)')
    .addUserOption((o) => o.setName('user').setDescription('Member yang mau di-kick').setRequired(true))
    .addStringOption(mod.reasonOption),

  async execute(interaction) {
    const missing = mod.botMissing(interaction, [PermissionFlagsBits.KickMembers]);
    if (missing) return mod.deny(interaction, missing);

    const target = await mod.fetchMember(interaction);
    if (!target) return mod.deny(interaction, 'Member itu tidak ada di server ini');

    const problem = mod.targetProblem(interaction, target);
    if (problem) return mod.deny(interaction, problem);
    if (!target.kickable) return mod.deny(interaction, 'Bot tidak bisa meng-kick member itu, cek posisi role bot');

    const reason = mod.getReason(interaction);
    const gif = mod.pickGif('kick');

    // DM dikirim sebelum kick, karena setelah keluar server biasanya DM-nya gagal
    const dmSent = await mod.tryDM(target.user, {
      embeds: [
        makeEmbed({
          color: COLORS.danger,
          title: "👢 You've been kicked!",
          description: `Kamu dikeluarkan dari **${interaction.guild.name}**\nAlasan: ${reason}`,
        }).setImage(gif),
      ],
    });

    await target.kick(mod.auditReason(interaction, reason));

    const embed = mod
      .actionEmbed({
        interaction,
        title: "👢 You've been kicked!",
        color: COLORS.danger,
        target: target.user,
        reason,
        description: `${target.user} dikeluarkan dari server. Pintunya masih terbuka kalau mau balik dan ikut aturan`,
      })
      .addFields({ name: 'DM ke member', value: dmSent ? 'Terkirim' : 'Tidak terkirim, DM-nya tertutup' })
      .setImage(gif);
    await interaction.reply({ embeds: [embed] });
    await mod.sendModLog(interaction.guild, embed);
  },
};
