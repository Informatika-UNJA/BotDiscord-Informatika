const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags, Routes } = require('discord.js');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const mod = require('../../utils/moderation');

// Discord hanya mau hapus massal pesan di bawah 14 hari. Kurangi 1 menit sebagai jarak aman.
const MAX_AGE_MS = 14 * 86_400_000 - 60_000;

module.exports = {
  adminOnly: true,
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Hapus 1 sampai 100 pesan terakhir di channel ini (maks umur 14 hari)')
    .addIntegerOption((o) =>
      o.setName('jumlah').setDescription('Berapa pesan yang dihapus').setRequired(true).setMinValue(1).setMaxValue(100)
    )
    .addStringOption(mod.reasonOption),

  async execute(interaction) {
    const channel = interaction.channel;
    const missing = mod.botMissing(
      interaction,
      [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageMessages],
      channel
    );
    if (missing) return mod.deny(interaction, missing);

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const fetched = await channel.messages.fetch({ limit: interaction.options.getInteger('jumlah') });
    const ids = fetched.filter((m) => Date.now() - m.createdTimestamp < MAX_AGE_MS).map((m) => m.id);
    if (ids.length === 0) {
      return mod.deny(interaction, 'Tidak ada pesan yang bisa dihapus. Discord cuma mengizinkan hapus massal untuk pesan di bawah 14 hari');
    }

    const reason = mod.getReason(interaction);
    const audit = mod.auditReason(interaction, reason);
    // Lewat REST langsung karena bulkDelete di discord.js tidak meneruskan alasan ke audit log
    if (ids.length === 1) {
      await interaction.client.rest.delete(Routes.channelMessage(channel.id, ids[0]), { reason: audit });
    } else {
      await interaction.client.rest.post(Routes.channelBulkDelete(channel.id), { body: { messages: ids }, reason: audit });
    }

    const skipped = fetched.size - ids.length;
    await interaction.editReply({
      embeds: [
        makeEmbed({
          color: COLORS.success,
          description: `🧹 ${ids.length} pesan dihapus${skipped ? `\n${skipped} pesan dilewati karena umurnya lebih dari 14 hari` : ''}`,
        }),
      ],
    });

    const logEmbed = mod
      .actionEmbed({ interaction, title: '🧹 Purge', color: COLORS.info, target: channel, reason })
      .addFields({ name: 'Jumlah', value: `${ids.length} pesan`, inline: true });
    await mod.sendModLog(interaction.guild, logEmbed);
  },
};
