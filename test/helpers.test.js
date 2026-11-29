const path = require('node:path');
const os = require('node:os');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `bot-test-helpers-${process.pid}.sqlite`);
process.env.ADMIN_ROLE_ID = '999';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EmbedBuilder, PermissionsBitField, PermissionFlagsBits, Collection } = require('discord.js');
const { FOOTER_TEXT } = require('../src/config/messages');
const { withFooter, makeEmbed, truncate } = require('../src/utils/embeds');
const { isAdmin } = require('../src/utils/permissions');
const { hitCooldown } = require('../src/utils/cooldown');

const SUBTEXT = `-# ${FOOTER_TEXT}`;

test('footer text is exact', () => {
  assert.equal(FOOTER_TEXT, '© Muhammad Aziz Syah Dani 2026');
});

test('withFooter turns a plain string into content with a subtext line', () => {
  assert.deepEqual(withFooter('Halo'), { content: `Halo\n${SUBTEXT}` });
});

test('withFooter sets the embed footer and leaves content alone', () => {
  const out = withFooter({ content: '@everyone', embeds: [new EmbedBuilder().setTitle('x').setFooter({ text: 'lama', iconURL: 'https://a.b/c.png' })] });
  assert.equal(out.content, '@everyone');
  const footer = out.embeds[0].toJSON().footer;
  assert.equal(footer.text, FOOTER_TEXT);
  assert.equal(footer.icon_url, undefined);
});

test('withFooter accepts raw embed JSON', () => {
  const out = withFooter({ embeds: [{ title: 'raw' }] });
  assert.equal(out.embeds[0].toJSON().footer.text, FOOTER_TEXT);
});

test('withFooter is idempotent for content', () => {
  const once = withFooter('Halo');
  assert.deepEqual(withFooter(once), once);
});

test('withFooter keeps content within 2000 chars', () => {
  const out = withFooter('a'.repeat(2000));
  assert.ok(out.content.length <= 2000);
  assert.ok(out.content.endsWith(SUBTEXT));
});

test('withFooter adds a subtext line to file-only messages', () => {
  const out = withFooter({ files: ['x.mp4'] });
  assert.equal(out.content, SUBTEXT);
});

test('withFooter leaves component-only updates alone', () => {
  assert.deepEqual(withFooter({ components: [] }), { components: [] });
});

test('withFooter does not touch content null when embeds exist', () => {
  const out = withFooter({ content: null, embeds: [{ title: 'a' }] });
  assert.equal(out.content, null);
});

test('makeEmbed truncates title and description and sets footer', () => {
  const e = makeEmbed({ title: 't'.repeat(300), description: 'd'.repeat(5000) }).toJSON();
  assert.equal(e.title.length, 256);
  assert.equal(e.description.length, 4096);
  assert.equal(e.footer.text, FOOTER_TEXT);
});

test('truncate leaves short strings and cuts long ones with an ellipsis', () => {
  assert.equal(truncate('abc', 5), 'abc');
  assert.equal(truncate('abcdef', 5), 'abcd…');
});

function fakeMember({ id = 'u1', ownerId = 'owner', perms = [], roleIds = [] } = {}) {
  const cache = new Collection(roleIds.map((rid) => [rid, { id: rid, name: `role-${rid}` }]));
  return { id, guild: { id: 'g1', ownerId }, permissions: new PermissionsBitField(perms), roles: { cache } };
}

test('isAdmin: plain member is rejected', () => {
  assert.equal(isAdmin(fakeMember()), false);
});

test('isAdmin: server owner passes', () => {
  assert.equal(isAdmin(fakeMember({ id: 'owner' })), true);
});

test('isAdmin: Administrator permission passes', () => {
  assert.equal(isAdmin(fakeMember({ perms: [PermissionFlagsBits.Administrator] })), true);
});

test('isAdmin: ADMIN_ROLE_ID holder passes without Administrator', () => {
  assert.equal(isAdmin(fakeMember({ roleIds: ['999'] })), true);
});

test('isAdmin: missing member is rejected', () => {
  assert.equal(isAdmin(null), false);
});

test('hitCooldown allows first hit, blocks until the window passes', () => {
  assert.equal(hitCooldown('t:u', 5000, 1000), 0);
  assert.equal(hitCooldown('t:u', 5000, 3000), 3000);
  assert.equal(hitCooldown('t:u', 5000, 6001), 0);
});

test('disableComponents disables every button in every row', () => {
  const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
  const { disableComponents } = require('../src/utils/components');
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('a').setLabel('A').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('b').setLabel('B').setStyle(ButtonStyle.Secondary)
  );
  const [out] = disableComponents([row.toJSON()]);
  assert.ok(out.toJSON().components.every((c) => c.disabled === true));
});

test('withFooter adds a subtext line to native poll messages', () => {
  assert.equal(withFooter({ poll: { question: { text: 'q' } } }).content, SUBTEXT);
  assert.equal(withFooter({ content: '@everyone', poll: {} }).content, `@everyone\n${SUBTEXT}`);
});
