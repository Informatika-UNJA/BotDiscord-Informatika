const path = require('node:path');
const os = require('node:os');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `bot-test-fun-${process.pid}.sqlite`);

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const FUN = require('../src/config/fun');
const { parseDice } = require('../src/commands/fun/roll').helpers;
const { ticTacToeWinner } = require('../src/commands/fun/tictactoe').helpers;
const { rpsWinner } = require('../src/commands/fun/rps').helpers;

test('parseDice reads NdS within limits', () => {
  assert.deepEqual(parseDice('2d6'), { count: 2, sides: 6 });
  assert.deepEqual(parseDice('d20'), { count: 1, sides: 20 });
  assert.deepEqual(parseDice(' 3D8 '), { count: 3, sides: 8 });
  for (const bad of ['0d6', '11d6', '1d1', '1d101', 'abc', '', '2d', 'd']) assert.equal(parseDice(bad), null, bad);
});

test('ticTacToeWinner finds rows, columns, diagonals and draws', () => {
  const b = (s) => [...s].map((c) => (c === '.' ? null : c));
  assert.equal(ticTacToeWinner(b('XXX......')), 'X');
  assert.equal(ticTacToeWinner(b('O..O..O..')), 'O');
  assert.equal(ticTacToeWinner(b('X...X...X')), 'X');
  assert.equal(ticTacToeWinner(b('..O.O.O..')), 'O');
  assert.equal(ticTacToeWinner(b('XOXXOOOXX')), 'draw');
  assert.equal(ticTacToeWinner(b('XO.......')), null);
});

test('rpsWinner follows batu > gunting > kertas > batu', () => {
  assert.equal(rpsWinner('batu', 'batu'), 0);
  assert.equal(rpsWinner('batu', 'gunting'), 1);
  assert.equal(rpsWinner('gunting', 'kertas'), 1);
  assert.equal(rpsWinner('kertas', 'batu'), 1);
  assert.equal(rpsWinner('gunting', 'batu'), 2);
});

test('trivia and code quiz items are well formed', () => {
  for (const q of [...FUN.trivia, ...FUN.kode]) {
    assert.equal(q.options.length, 4, q.question ?? q.code);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4);
    assert.equal(new Set(q.options).size, 4, `duplicate option in ${q.question ?? q.code}`);
  }
  assert.ok(FUN.trivia.length >= 10 && FUN.kode.length >= 10);
});

const hasPython = !spawnSync('python3', ['--version']).error;

test('every code quiz answer matches the real program output', () => {
  for (const q of FUN.kode) {
    if (q.lang === 'py' && !hasPython) continue;
    const run = q.lang === 'js' ? spawnSync(process.execPath, ['-e', q.code]) : spawnSync('python3', ['-c', q.code]);
    assert.equal(run.status, 0, `${q.code}\n${run.stderr}`);
    assert.equal(run.stdout.toString().trim(), q.options[q.answer], q.code);
  }
});

test('fun text pools are not empty', () => {
  assert.ok(FUN.eightBall.length >= 10);
  assert.ok(FUN.wyr.every((w) => w.length === 2));
  assert.ok(FUN.alasan.pembuka.length && FUN.alasan.kejadian.length && FUN.alasan.penutup.length);
});
