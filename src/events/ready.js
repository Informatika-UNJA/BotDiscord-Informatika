const { Events } = require('discord.js');
const { startPresenceRotation } = require('../utils/presence');
const logger = require('../utils/logger');

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    logger.success(`Bot online sebagai ${client.user.tag}`);
    startPresenceRotation(client);
  },
};
