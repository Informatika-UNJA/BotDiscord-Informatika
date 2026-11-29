const path = require('node:path');
const os = require('node:os');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `bot-test-pengumuman-${process.pid}.sqlite`);

const test = require('node:test');
const assert = require('node:assert/strict');
const { ANNOUNCE_COLORS, FOOTER_TEXT } = require('../src/config/messages');
const { buildAnnouncementEmbed } = require('../src/utils/embeds');
const { helpers } = require('../src/commands/pengumuman/pengumuman');

test('resolveColor reads presets and hex, rejects bad hex', () => {
  assert.equal(helpers.resolveColor('tugas', null), ANNOUNCE_COLORS.tugas);
  assert.equal(helpers.resolveColor(null, '#FF0000'), 0xff0000);
  assert.equal(helpers.resolveColor('info', '00ff00'), 0x00ff00);
  assert.equal(helpers.resolveColor(null, 'merah'), 'invalid');
  assert.equal(helpers.resolveColor(null, null), null);
});

test('isHttpUrl only accepts http(s) links', () => {
  assert.equal(helpers.isHttpUrl('https://hmifunja.my.id/tugas'), true);
  assert.equal(helpers.isHttpUrl('http://contoh.com'), true);
  assert.equal(helpers.isHttpUrl('javascript:alert(1)'), false);
  assert.equal(helpers.isHttpUrl('bukan link'), false);
  assert.equal(helpers.isHttpUrl(`https://a.com/${'x'.repeat(600)}`), false);
});

test('mention codes round-trip and only ping what was chosen', () => {
  assert.deepEqual(helpers.decodeMention('n'), { content: undefined, allowedMentions: { parse: [] } });
  assert.deepEqual(helpers.decodeMention('e'), { content: '@everyone', allowedMentions: { parse: ['everyone'] } });
  assert.deepEqual(helpers.decodeMention('123456789012345678'), {
    content: '<@&123456789012345678>',
    allowedMentions: { roles: ['123456789012345678'] },
  });
  assert.equal(helpers.encodeMention({ everyone: true, roleId: '1' }), 'e');
  assert.equal(helpers.encodeMention({ everyone: false, roleId: '42' }), '42');
  assert.equal(helpers.encodeMention({ everyone: false, roleId: null }), 'n');
});

test('announcement embed uses the description, palette color and standard footer', () => {
  const e = buildAnnouncementEmbed({
    judul: 'Kumpul tugas',
    pesan: 'Baris 1\nBaris 2',
    color: ANNOUNCE_COLORS.penting,
    fields: [{ name: 'Deadline', value: 'Jumat', inline: true }],
  }).toJSON();
  assert.equal(e.description, 'Baris 1\nBaris 2');
  assert.equal(e.color, ANNOUNCE_COLORS.penting);
  assert.equal(e.footer.text, FOOTER_TEXT);
  assert.equal(e.footer.icon_url, undefined);
  assert.equal(e.fields[0].name, 'Deadline');
});

test('poll keeps old limits and accepts up to 10 options', () => {
  const json = require('../src/commands/pengumuman/pengumuman').data.toJSON();
  const polling = json.options.find((o) => o.name === 'polling');
  const names = polling.options.map((o) => o.name);
  for (let i = 1; i <= 10; i += 1) assert.ok(names.includes(`opsi${i}`), `opsi${i}`);
  const kirim = json.options.find((o) => o.name === 'kirim');
  for (const old of ['judul', 'pesan', 'channel', 'gambar', 'tag_everyone']) {
    assert.ok(kirim.options.some((o) => o.name === old), old);
  }
});
