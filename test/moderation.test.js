const path = require('node:path');
const os = require('node:os');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `bot-test-moderation-${process.pid}.sqlite`);

const test = require('node:test');
const assert = require('node:assert/strict');
const { PermissionsBitField, PermissionFlagsBits } = require('discord.js');
const { parseDuration, formatDuration, checkTarget, checkRoleAssignable } = require('../src/utils/moderation');
const { warningsRepo, stateRepo } = require('../src/database/repositories');

test('parseDuration reads single and combined units', () => {
  assert.equal(parseDuration('10m'), 600_000);
  assert.equal(parseDuration('2h'), 7_200_000);
  assert.equal(parseDuration('1d'), 86_400_000);
  assert.equal(parseDuration('1h30m'), 5_400_000);
  assert.equal(parseDuration(' 1H 30M '), 5_400_000);
  assert.equal(parseDuration('45s'), 45_000);
});

test('parseDuration rejects junk, zero and empty input', () => {
  for (const bad of ['abc', '0m', '', '10', 'm10', '1x', null, undefined, '10m-5s']) {
    assert.equal(parseDuration(bad), null, `input ${bad}`);
  }
});

test('formatDuration writes Indonesian units', () => {
  assert.equal(formatDuration(5_400_000), '1 jam 30 menit');
  assert.equal(formatDuration(86_400_000 * 28), '28 hari');
  assert.equal(formatDuration(45_000), '45 detik');
});

const guild = { id: 'g' };
const member = (id, pos, perms = []) => ({
  id,
  guild,
  roles: { highest: { position: pos } },
  permissions: new PermissionsBitField(perms),
});
const ctx = (overrides = {}) => ({
  executor: member('exec', 5),
  target: member('target', 2),
  me: member('bot', 10),
  ownerId: 'owner',
  ...overrides,
});

test('checkTarget allows a lower member', () => {
  assert.equal(checkTarget(ctx()), null);
});

test('checkTarget blocks self, the bot and the owner', () => {
  assert.match(checkTarget(ctx({ target: member('exec', 1) })), /diri sendiri/);
  assert.match(checkTarget(ctx({ target: member('bot', 1) })), /bot/i);
  assert.match(checkTarget(ctx({ target: member('owner', 1) })), /owner/i);
});

test('checkTarget blocks an equal or higher target than the executor', () => {
  assert.match(checkTarget(ctx({ target: member('target', 5) })), /role kamu/);
});

test('checkTarget lets the owner act on anyone below the bot', () => {
  assert.equal(checkTarget(ctx({ executor: member('owner', 0), target: member('target', 7) })), null);
});

test('checkTarget blocks a target at or above the bot', () => {
  assert.match(checkTarget(ctx({ executor: member('owner', 0), target: member('target', 10) })), /role bot/);
});

const role = (id, pos, perms = [], managed = false) => ({ id, position: pos, managed, permissions: new PermissionsBitField(perms) });
const roleCtx = (overrides = {}) => ({
  executor: member('exec', 5, [PermissionFlagsBits.ManageRoles, PermissionFlagsBits.KickMembers]),
  me: member('bot', 10),
  ownerId: 'owner',
  role: role('r', 3, [PermissionFlagsBits.KickMembers]),
  ...overrides,
});

test('checkRoleAssignable allows a lower role with permissions the executor has', () => {
  assert.equal(checkRoleAssignable(roleCtx()), null);
});

test('checkRoleAssignable blocks @everyone and managed roles', () => {
  assert.match(checkRoleAssignable(roleCtx({ role: role('g', 0) })), /everyone/);
  assert.match(checkRoleAssignable(roleCtx({ role: role('r', 3, [], true) })), /integrasi/);
});

test('checkRoleAssignable blocks roles at or above the executor or the bot', () => {
  assert.match(checkRoleAssignable(roleCtx({ role: role('r', 5) })), /role tertinggi kamu/);
  assert.match(checkRoleAssignable(roleCtx({ executor: member('owner', 0), role: role('r', 10) })), /role bot/);
});

test('checkRoleAssignable blocks a role carrying permissions the executor lacks', () => {
  assert.match(checkRoleAssignable(roleCtx({ role: role('r', 3, [PermissionFlagsBits.BanMembers]) })), /izin/);
});

test('checkRoleAssignable lets the owner give any role below the bot', () => {
  assert.equal(checkRoleAssignable(roleCtx({ executor: member('owner', 0), role: role('r', 9, [PermissionFlagsBits.Administrator]) })), null);
});

test('warningsRepo adds, lists newest first, counts and clears per user', () => {
  warningsRepo.add({ guildId: 'g', userId: 'u', moderatorId: 'm', reason: 'satu' });
  warningsRepo.add({ guildId: 'g', userId: 'u', moderatorId: 'm', reason: 'dua' });
  warningsRepo.add({ guildId: 'g', userId: 'lain', moderatorId: 'm', reason: 'x' });
  assert.equal(warningsRepo.count('g', 'u'), 2);
  assert.equal(warningsRepo.list('g', 'u')[0].reason, 'dua');
  assert.equal(warningsRepo.clear('g', 'u'), 2);
  assert.equal(warningsRepo.count('g', 'u'), 0);
  assert.equal(warningsRepo.count('g', 'lain'), 1);
});

test('stateRepo stores and overwrites a key', () => {
  assert.equal(stateRepo.get('presence_status'), null);
  stateRepo.set('presence_status', 'idle');
  stateRepo.set('presence_status', 'dnd');
  assert.equal(stateRepo.get('presence_status'), 'dnd');
});

test('parseSlowmode: input salah ditolak, bukan diam-diam mematikan slowmode', () => {
  const { parseSlowmode } = require('../src/commands/moderasi/slowmode').helpers;
  assert.equal(parseSlowmode('abc'), null);
  assert.equal(parseSlowmode('10'), null);
  assert.equal(parseSlowmode('off'), 0);
  assert.equal(parseSlowmode('0'), 0);
  assert.equal(parseSlowmode('10s'), 10);
  assert.equal(parseSlowmode('6h'), 21_600);
});
