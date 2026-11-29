const path = require('node:path');
const os = require('node:os');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `bot-test-presence-${process.pid}.sqlite`);

const test = require('node:test');
const assert = require('node:assert/strict');
const { renderStatus, resolveIntervalSeconds } = require('../src/utils/presence');
const statusConfig = require('../src/config/status');

// 2026-11-20 10:00 WIB = 03:00 UTC
const base = {
  countUser: 42,
  members: 300,
  now: new Date('2026-11-20T03:00:00Z'),
  countdown: null,
  commands: ['ping'],
  uptimeMs: 2 * 3_600_000 + 5 * 60_000,
  pick: (list) => list[0],
};

test('the first six status texts keep the required order', () => {
  assert.deepEqual(statusConfig.texts.slice(0, 6), [
    'Informatika UNJA | Since 2023',
    'Watching {count_user} online!',
    'Informatika on top!',
    "Don't forget",
    'to finish your',
    'Assignments!',
  ]);
});

test('renderStatus fills count_user and members', () => {
  assert.equal(renderStatus('Watching {count_user} online!', base), 'Watching 42 online!');
  assert.equal(renderStatus('{members} anggota', base), '300 anggota');
});

test('renderStatus skips a text whose number is not known yet', () => {
  assert.equal(renderStatus('Watching {count_user} online!', { ...base, countUser: null }), null);
});

test('renderStatus picks the greeting by WIB hour', () => {
  const at = (iso) => renderStatus('{greeting}', { ...base, now: new Date(iso) });
  assert.equal(at('2026-11-20T00:00:00Z'), statusConfig.greetings.pagi); // 07 WIB
  assert.equal(at('2026-11-20T05:00:00Z'), statusConfig.greetings.siang); // 12 WIB
  assert.equal(at('2026-11-20T09:00:00Z'), statusConfig.greetings.sore); // 16 WIB
  assert.equal(at('2026-11-20T14:00:00Z'), statusConfig.greetings.malam); // 21 WIB
  assert.equal(at('2026-11-19T21:30:00Z'), statusConfig.greetings.pagi); // 04:30 WIB
});

test('renderStatus counts down in WIB days', () => {
  const cd = (date) => renderStatus('{countdown}', { ...base, countdown: { date, label: 'UAS' } });
  assert.equal(cd('2026-12-01'), 'UAS tinggal 11 hari lagi');
  assert.equal(cd('2026-11-20'), 'UAS hari ini, semangat!');
  assert.equal(cd('2026-11-19'), null);
  assert.equal(renderStatus('{countdown}', base), null);
});

test('renderStatus fills command, uptime and tip', () => {
  assert.equal(renderStatus('Coba /{command}', base), 'Coba /ping');
  assert.equal(renderStatus('{uptime}', base), '2 jam 5 menit');
  assert.equal(renderStatus('{tip}', base), statusConfig.tips[0]);
});

test('renderStatus caps custom status at 128 characters', () => {
  assert.equal(renderStatus('x'.repeat(200), base).length, 128);
});

test('resolveIntervalSeconds defaults to 30 and never goes below 15', () => {
  assert.equal(resolveIntervalSeconds(undefined), 30);
  assert.equal(resolveIntervalSeconds('abc'), 30);
  assert.equal(resolveIntervalSeconds('5'), 15);
  assert.equal(resolveIntervalSeconds('45'), 45);
});
