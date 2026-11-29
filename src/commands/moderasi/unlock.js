const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { COLORS } = require('../../config/messages');
const mod = require('../../utils/moderation');

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('unlock')
    .setDescription('Buka lagi channel yang dikunci')
    .addChannelOption((o) =>
      o
        .setName('channel')
        .setDescription('Channel yang dibuka (default: channel ini)')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
    )
    .addStringOption(mod.reasonOption),

  async execute(interaction) {
    const channel = interaction.options.getChannel('channel') || interaction.channel;
    const missing = mod.botMissing(interaction, [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageRoles], channel);
    if (missing) return mod.deny(interaction, missing);

    const everyone = interaction.guild.roles.everyone;
    if (!channel.permissionOverwrites.cache.get(everyone.id)?.deny.has(PermissionFlagsBits.SendMessages)) {
      return mod.deny(interaction, 'Channel itu tidak sedang dikunci');
    }

    // shortcut: izin dikembalikan ke "ikut kategori/server", bukan ke nilai persis sebelum /lock. Cukup selama channel tidak punya override khusus untuk @everyone.
    const reason = mod.getReason(interaction);
    await channel.permissionOverwrites.edit(
      everyone,
      { SendMessages: null, SendMessagesInThreads: null },
      { reason: mod.auditReason(interaction, reason) }
    );

    const embed = mod.actionEmbed({ interaction, title: '🔓 Channel dibuka', color: COLORS.success, target: channel, reason });
    await interaction.reply({ embeds: [embed] });
    await mod.sendModLog(interaction.guild, embed);
  },
};
