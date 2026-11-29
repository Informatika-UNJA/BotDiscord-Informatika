const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const config = require('../config/config');
const { COLORS } = require('../config/messages');
const { settingsRepo } = require('../database/repositories');

/**
 * Mengecek apakah seorang GuildMember memiliki role "ADMIN IF".
 * Prioritas pengecekan:
 *  1. admin_role_id yang diset lewat /pengaturan admin-role (per-server, tersimpan di DB)
 *  2. ADMIN_ROLE_ID dari .env
 *  3. Fallback: mencocokkan nama role persis "ADMIN IF" (case-insensitive)
 */
function isAdminIF(member) {
  if (!member) return false;

  const settings = settingsRepo.get(member.guild.id);
  const configuredId = settings?.admin_role_id || config.adminRoleId;

  if (configuredId && member.roles.cache.has(configuredId)) return true;

  return member.roles.cache.some(
    (role) => role.name.trim().toLowerCase() === config.adminRoleNameFallback.toLowerCase()
  );
}

/**
 * Satu-satunya cek akses admin bot: owner server, permission Administrator, atau lolos isAdminIF di atas.
 * Dipakai untuk semua command adminOnly (lama dan baru) dan /help.
 */
function isAdmin(member) {
  if (!member) return false;
  if (member.id === member.guild?.ownerId) return true;
  if (member.permissions?.has?.(PermissionFlagsBits.Administrator)) return true;
  return isAdminIF(member);
}

function resolveAdminRole(guild) {
  const settings = settingsRepo.get(guild.id);
  const configuredId = settings?.admin_role_id || config.adminRoleId;
  if (configuredId) {
    const role = guild.roles.cache.get(configuredId);
    if (role) return role;
  }
  return (
    guild.roles.cache.find(
      (role) => role.name.trim().toLowerCase() === config.adminRoleNameFallback.toLowerCase()
    ) || null
  );
}

function noPermissionEmbed() {
  return new EmbedBuilder()
    .setColor(COLORS.danger)
    .setTitle('⛔ Akses ditolak')
    .setDescription('Command ini khusus admin, yaitu yang punya role **ADMIN IF** atau permission **Administrator**')
    .setTimestamp();
}

module.exports = { isAdminIF, isAdmin, resolveAdminRole, noPermissionEmbed };
