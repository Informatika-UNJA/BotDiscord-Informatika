const path = require('node:path');
const os = require('node:os');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `bot-test-help-${process.pid}.sqlite`);

const test = require('node:test');
const assert = require('node:assert/strict');
const { FOOTER_TEXT } = require('../src/config/messages');
const { buildHelpEmbed } = require('../src/commands/umum/help').helpers;
const { loadCommands } = require('../src/handlers/commandHandler');

const cmd = (name, category, adminOnly = false, description = `Fungsi ${name}`) => ({ data: { name, description }, category, adminOnly });
const sample = [cmd('ping', 'umum'), cmd('8ball', 'fun'), cmd('ban', 'moderasi', true), cmd('baru', 'kategori-baru')];
const options = { himpunanUrl: 'https://hmifunja.my.id', hasBanner: false };

const allText = (embed) => JSON.stringify(embed.toJSON());

test('member biasa tidak melihat command admin', () => {
  const text = allText(buildHelpEmbed(sample, { ...options, admin: false }));
  assert.match(text, /\/ping/);
  assert.match(text, /\/8ball/);
  assert.doesNotMatch(text, /\/ban/);
  assert.doesNotMatch(text, /Moderasi/);
});

test('admin melihat command admin di kategori Moderasi', () => {
  const embed = buildHelpEmbed(sample, { ...options, admin: true }).toJSON();
  const mod = embed.fields.find((f) => f.name.includes('Moderasi'));
  assert.ok(mod);
  assert.match(mod.value, /\/ban/);
});

test('kategori baru tetap muncul tanpa diedit manual', () => {
  assert.match(allText(buildHelpEmbed(sample, { ...options, admin: false })), /\/baru/);
});

test('link website himpunan dan footer standar ada', () => {
  const embed = buildHelpEmbed(sample, { ...options, admin: false }).toJSON();
  assert.match(embed.description, /\[Kunjungi website himpunan\]\(https:\/\/hmifunja\.my\.id\)/);
  assert.equal(embed.footer.text, FOOTER_TEXT);
});

test('banner hanya dipasang kalau filenya ada', () => {
  assert.equal(buildHelpEmbed(sample, { ...options, admin: false }).toJSON().image, undefined);
  assert.equal(buildHelpEmbed(sample, { ...options, admin: false, hasBanner: true }).toJSON().image.url, 'attachment://help-banner.png');
});

test('daftar panjang tetap di dalam batas embed Discord', () => {
  const many = Array.from({ length: 300 }, (_, i) => cmd(`cmd${i}`, i % 2 ? 'fun' : 'umum', false, 'x'.repeat(90)));
  const embed = buildHelpEmbed(many, { ...options, admin: true }).toJSON();
  assert.ok(embed.fields.length <= 25);
  assert.ok(embed.fields.every((f) => f.value.length <= 1024 && f.name.length <= 256));
  const total = (embed.title?.length ?? 0) + (embed.description?.length ?? 0) + embed.footer.text.length +
    embed.fields.reduce((n, f) => n + f.name.length + f.value.length, 0);
  assert.ok(total <= 6000, `total ${total}`);
});

test('semua command asli punya kategori dari nama foldernya', () => {
  const commands = loadCommands();
  assert.equal(commands.get('ping').category, 'umum');
  assert.equal(commands.get('ban').category, 'moderasi');
  assert.ok([...commands.values()].every((c) => typeof c.category === 'string'));
});
