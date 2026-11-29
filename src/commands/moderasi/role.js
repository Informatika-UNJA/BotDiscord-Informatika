const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { COLORS } = require('../../config/messages');
const mod = require('../../utils/moderation');

const withTargetOptions = (sub) =>
  sub
    .addUserOption((o) => o.setName('user').setDescription('Member tujuan').setRequired(true))
    .addRoleOption((o) => o.setName('role').setDescription('Role-nya').setRequired(true))
    .addStringOption(mod.reasonOption);

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('role')
    .setDescription('Tambah atau cabut role member')
    .addSubcommand((sub) => withTargetOptions(sub.setName('tambah').setDescription('Kasih role ke member')))
    .addSubcommand((sub) => withTargetOptions(sub.setName('cabut').setDescription('Cabut role dari member'))),

  async execute(interaction) {
    const missing = mod.botMissing(interaction, [PermissionFlagsBits.ManageRoles]);
    if (missing) return mod.deny(interaction, missing);

    const target = await mod.fetchMember(interaction);
    if (!target) return mod.deny(interaction, 'Member itu tidak ada di server ini');

    const role = interaction.options.getRole('role');
    const problem =
      mod.targetProblem(interaction, target) ||
      mod.checkRoleAssignable({
        executor: interaction.member,
        me: interaction.guild.members.me,
        role,
        ownerId: interaction.guild.ownerId,
      });
    if (problem) return mod.deny(interaction, problem);

    const adding = interaction.options.getSubcommand() === 'tambah';
    const has = target.roles.cache.has(role.id);
    if (adding && has) return mod.deny(interaction, `${target.user} sudah punya role ${role}`);
    if (!adding && !has) return mod.deny(interaction, `${target.user} memang tidak punya role ${role}`);

    const reason = mod.getReason(interaction);
    const audit = mod.auditReason(interaction, reason);
    if (adding) await target.roles.add(role, audit);
    else await target.roles.remove(role, audit);

    const embed = mod
      .actionEmbed({
        interaction,
        title: adding ? '➕ Role ditambahkan' : '➖ Role dicabut',
        color: adding ? COLORS.success : COLORS.warning,
        target: target.user,
        reason,
      })
      .addFields({ name: 'Role', value: `${role}`, inline: true });
    await interaction.reply({ embeds: [embed] });
    await mod.sendModLog(interaction.guild, embed);
  },
};
