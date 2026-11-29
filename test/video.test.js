const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
process.env.DATABASE_PATH = path.join(os.tmpdir(), `bot-test-video-${process.pid}.sqlite`);

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateVideoUrl, classifyYtdlpError, buildYtdlpArgs, createLimiter, withVideo } = require('../src/utils/video');

test('validateVideoUrl accepts the supported platforms including short links', () => {
  const ok = {
    'https://www.tiktok.com/@user/video/7300000000000000000': 'TikTok',
    'https://vt.tiktok.com/ZSabc123/': 'TikTok',
    'https://vm.tiktok.com/ZMabc123/': 'TikTok',
    'https://www.youtube.com/watch?v=jNQXAC9IVRw': 'YouTube',
    'https://youtube.com/shorts/abc123': 'YouTube',
    'https://youtu.be/jNQXAC9IVRw': 'YouTube',
    'https://www.instagram.com/reel/Cabc123/': 'Instagram',
    'https://instagram.com/p/Cabc123/': 'Instagram',
  };
  for (const [url, platform] of Object.entries(ok)) assert.equal(validateVideoUrl(url).platform, platform, url);
});

test('validateVideoUrl strips the fragment', () => {
  assert.equal(validateVideoUrl('https://youtu.be/abc#t=10').url, 'https://youtu.be/abc');
});

test('validateVideoUrl rejects non-https, credentials, ports, IPs and localhost', () => {
  for (const bad of [
    'http://www.youtube.com/watch?v=x',
    'https://user:pass@www.youtube.com/watch?v=x',
    'https://www.youtube.com:8443/watch?v=x',
    'https://127.0.0.1/video.mp4',
    'https://[::1]/x',
    'https://localhost/x',
    'https://169.254.169.254/latest/meta-data',
    'javascript:alert(1)',
    'bukan link',
    '',
    `https://youtu.be/${'a'.repeat(600)}`,
  ]) {
    assert.equal(validateVideoUrl(bad).error, 'invalid', bad);
  }
});

test('validateVideoUrl reports other hosts as unsupported, including look-alikes', () => {
  for (const other of ['https://vimeo.com/1', 'https://youtube.com.evil.com/x', 'https://evil.com/?u=youtube.com', 'https://notyoutube.com/x']) {
    assert.equal(validateVideoUrl(other).error, 'unsupported', other);
  }
});

test('classifyYtdlpError maps yt-dlp messages to user-facing reasons', () => {
  assert.equal(classifyYtdlpError("ERROR: [youtube] x: Private video. Sign in if you've been granted access"), 'private');
  assert.equal(classifyYtdlpError('ERROR: Sign in to confirm your age'), 'private');
  assert.equal(classifyYtdlpError("ERROR: [youtube] x: Sign in to confirm you're not a bot"), 'blocked');
  assert.equal(classifyYtdlpError('ERROR: unable to download: HTTP Error 403: Forbidden'), 'blocked');
  assert.equal(classifyYtdlpError('ERROR: [instagram] x: login required'), 'blocked');
  assert.equal(classifyYtdlpError('ERROR: [youtube] x: Video unavailable'), 'unavailable');
  assert.equal(classifyYtdlpError('[download] Me at the zoo does not pass filter (duration <=? 180), skipping ..'), 'too_long');
  assert.equal(classifyYtdlpError('File is larger than max-filesize (30000000 bytes > 26214400 bytes). Aborting.'), 'too_big');
  assert.equal(classifyYtdlpError('ERROR: Unsupported URL: https://x'), 'unsupported');
  assert.equal(classifyYtdlpError('something else'), 'failed');
});

test('buildYtdlpArgs is an argument array with every safety limit', () => {
  const args = buildYtdlpArgs({ url: 'https://youtu.be/x', dir: '/tmp/v', maxBytes: 10485760, maxDuration: 180, youtube: false });
  assert.ok(Array.isArray(args));
  for (const flag of ['--no-playlist', '--max-filesize', '--match-filter', '-P', '--print']) assert.ok(args.includes(flag), flag);
  assert.equal(args[args.indexOf('-I') + 1], '1');
  assert.equal(args[args.indexOf('--max-filesize') + 1], '10485760');
  assert.match(args[args.indexOf('--match-filter') + 1], /duration <=\? 180/);
  assert.deepEqual(args.slice(-2), ['--', 'https://youtu.be/x']);
  assert.ok(!args.includes('--js-runtimes'));
  assert.ok(buildYtdlpArgs({ url: 'https://youtu.be/x', dir: '/tmp/v', maxBytes: 1, maxDuration: 1, youtube: true }).includes('--js-runtimes'));
});

test('createLimiter never runs more than max tasks at once', async () => {
  const limiter = createLimiter(1);
  let running = 0;
  let peak = 0;
  const task = () =>
    limiter.run(async () => {
      running += 1;
      peak = Math.max(peak, running);
      await new Promise((r) => setTimeout(r, 10));
      running -= 1;
    });
  const all = [task(), task(), task()];
  assert.equal(limiter.pending, 2);
  await Promise.all(all);
  assert.equal(peak, 1);
});

function fakeYtdlp(body) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fake-ytdlp-'));
  const bin = path.join(dir, 'yt-dlp');
  fs.writeFileSync(bin, `#!${process.execPath}\n${body}`);
  fs.chmodSync(bin, 0o755);
  return bin;
}

test('withVideo hands over the downloaded file, then deletes the temp folder', async () => {
  const bin = fakeYtdlp(`
    const fs = require('fs'); const path = require('path');
    const dir = process.argv[process.argv.indexOf('-P') + 1];
    const file = path.join(dir, 'abc.mp4');
    fs.writeFileSync(file, Buffer.alloc(1000));
    console.log([file, 'Judul "uji"', 'Uploader'].map((v) => JSON.stringify(v)).join('\\t'));
  `);
  let seen;
  const result = await withVideo({ url: 'https://youtu.be/x', maxBytes: 5000, maxDuration: 180, bin, timeoutMs: 10_000 }, async (file) => {
    seen = file;
    assert.ok(fs.existsSync(file.path));
  });
  assert.equal(result.error, undefined);
  assert.equal(seen.title, 'Judul "uji"');
  assert.equal(seen.uploader, 'Uploader');
  assert.equal(seen.size, 1000);
  assert.equal(fs.existsSync(path.dirname(seen.path)), false);
});

test('withVideo reports yt-dlp failures and a missing binary', async () => {
  const bin = fakeYtdlp(`console.error('ERROR: [youtube] x: Private video'); process.exit(1);`);
  const run = (b) => withVideo({ url: 'https://youtu.be/x', maxBytes: 5000, maxDuration: 180, bin: b, timeoutMs: 10_000 }, async () => {});
  assert.equal((await run(bin)).error, 'private');
  assert.equal((await run('/nonexistent/yt-dlp')).error, 'missing_tool');
});

test('withVideo refuses a file bigger than the upload limit', async () => {
  const bin = fakeYtdlp(`
    const fs = require('fs'); const path = require('path');
    const file = path.join(process.argv[process.argv.indexOf('-P') + 1], 'big.mp4');
    fs.writeFileSync(file, Buffer.alloc(9000));
    console.log([file, 't', 'u'].map((v) => JSON.stringify(v)).join('\\t'));
  `);
  const result = await withVideo({ url: 'https://youtu.be/x', maxBytes: 5000, maxDuration: 180, bin, timeoutMs: 10_000 }, async () => {
    throw new Error('should not be called');
  });
  assert.equal(result.error, 'too_big');
});
