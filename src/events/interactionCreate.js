const { Events, MessageFlags } = require('discord.js');
const { isAdmin, noPermissionEmbed } = require('../utils/permissions');
const { CUSTOM_ID, handleVerifyButton, handleVerifyModalSubmit } = require('../handlers/verifyHandler');
const { withFooter } = require('../utils/embeds');
const { hitCooldown } = require('../utils/cooldown');
const logger = require('../utils/logger');

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction) {
    applyFooter(interaction);
    try {
      if (interaction.isChatInputCommand()) {
        return await handleChatInputCommand(interaction);
      }

      if (interaction.isButton() && interaction.customId === CUSTOM_ID.BUTTON) {
        return await handleVerifyButton(interaction);
      }

      if (interaction.isModalSubmit() && interaction.customId === CUSTOM_ID.MODAL) {
        return await handleVerifyModalSubmit(interaction);
      }

      // Tombol, menu, dan modal milik command lain: customId diawali "<nama command>:"
      if (interaction.isMessageComponent() || interaction.isModalSubmit()) {
        const command = interaction.client.commands.get(interaction.customId.split(':')[0]);
        if (command?.handleComponent) return await command.handleComponent(interaction);
      }
    } catch (err) {
      logger.error('Terjadi error saat memproses interaksi:', err);
      const payload = {
        content: '⚠️ Waduh, ada error yang tidak terduga waktu memproses permintaanmu',
        flags: MessageFlags.Ephemeral,
      };
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply(payload).catch(() => {});
      } else {
        await interaction.reply(payload).catch(() => {});
      }
    }
  },
};

// Semua balasan interaksi (command lama dan baru, tombol, modal, error) lewat sini,
// jadi footer cukup dipasang sekali tanpa mengubah tiap file command.
function applyFooter(interaction) {
  for (const method of ['reply', 'editReply', 'followUp', 'update']) {
    if (typeof interaction[method] !== 'function') continue;
    const original = interaction[method].bind(interaction);
    interaction[method] = (payload) => original(withFooter(payload));
  }
}

async function handleChatInputCommand(interaction) {
  const command = interaction.client.commands.get(interaction.commandName);
  if (!command) return;

  if (command.adminOnly && !isAdmin(interaction.member)) {
    return interaction.reply({ embeds: [noPermissionEmbed()], flags: MessageFlags.Ephemeral });
  }

  if (command.cooldown) {
    const left = hitCooldown(`${command.data.name}:${interaction.user.id}`, command.cooldown * 1000);
    if (left) {
      return interaction.reply({
        content: `Sabar dulu ya, ${command.data.name} bisa dipakai lagi ${Math.ceil(left / 1000)} detik lagi`,
        flags: MessageFlags.Ephemeral,
      });
    }
  }

  await command.execute(interaction);
}
