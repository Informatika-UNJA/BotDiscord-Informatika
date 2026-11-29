const path = require('node:path');
const os = require('node:os');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `bot-test-commands-${process.pid}.sqlite`);

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCommands } = require('../src/handlers/commandHandler');

const commands = loadCommands();
const json = [...commands.values()].map((c) => c.data.toJSON());

test('every command builds valid JSON with a short description', () => {
  for (const c of json) {
    assert.match(c.name, /^[-_\p{Ll}\p{N}]{1,32}$/u, c.name);
    assert.ok(c.description.length >= 1 && c.description.length <= 100, `${c.name}: ${c.description.length}`);
    assert.ok((c.options?.length ?? 0) <= 25, c.name);
  }
});

test('command names are unique and old commands still exist', () => {
  const names = json.map((c) => c.name);
  assert.equal(new Set(names).size, names.length);
  for (const old of ['ping', 'verify', 'verifikasi', 'mahasiswa', 'role-mapping', 'pengaturan', 'komting', 'pengumuman']) {
    assert.ok(names.includes(old), old);
  }
});

test('moderation commands are admin-only and do not hide behind default permissions', () => {
  const mods = ['mute', 'unmute', 'kick', 'ban', 'unban', 'warn', 'warnings', 'clearwarns', 'purge', 'slowmode', 'lock', 'unlock', 'nick', 'role'];
  for (const name of mods) {
    const cmd = commands.get(name);
    assert.ok(cmd, `${name} missing`);
    assert.equal(cmd.adminOnly, true, name);
    assert.equal(cmd.data.toJSON().default_member_permissions ?? null, null, name);
  }
});
