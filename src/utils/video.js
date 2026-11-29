const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');

// Hanya host ini yang boleh diproses (termasuk link pendek). Host lain, IP, dan localhost otomatis ditolak.
const ALLOWED_HOSTS = {
  'tiktok.com': 'TikTok',
  'www.tiktok.com': 'TikTok',
  'm.tiktok.com': 'TikTok',
  'vm.tiktok.com': 'TikTok',
  'vt.tiktok.com': 'TikTok',
  'youtube.com': 'YouTube',
  'www.youtube.com': 'YouTube',
  'm.youtube.com': 'YouTube',
  'youtu.be': 'YouTube',
  'instagram.com': 'Instagram',
  'www.instagram.com': 'Instagram',
};

/** { url, platform } kalau aman diproses, atau { error: 'invalid' | 'unsupported' } */
function validateVideoUrl(raw) {
  const text = String(raw ?? '').trim();
  if (!text || text.length > 500) return { error: 'invalid' };

  let url;
  try {
    url = new URL(text);
  } catch {
    return { error: 'invalid' };
  }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return { error: 'invalid' };
  if (net.isIP(host) || host === 'localhost' || host.endsWith('.localhost') || !host.includes('.')) return { error: 'invalid' };

  const platform = ALLOWED_HOSTS[host];
  if (!platform) return { error: 'unsupported' };
  url.hash = '';
  return { url: url.toString(), platform };
}

/** Terjemahkan pesan error yt-dlp jadi alasan yang bisa dijelaskan ke user. Urutan cek penting. */
function classifyYtdlpError(text) {
  if (/does not pass filter/i.test(text)) return 'too_long';
  if (/larger than max-filesize|requested format is not available/i.test(text)) return 'too_big';
  if (/unsupported url/i.test(text)) return 'unsupported';
  if (/private|confirm your age|age.?restrict|members.only|inappropriate/i.test(text)) return 'private';
  if (/not a bot|login required|log in|sign in|cookies|http error 4(03|29)|too many requests|rate.?limit|blocked|not available in your country/i.test(text)) {
    return 'blocked';
  }
  if (/unavailable|has been removed|does not exist|http error 404|no longer available/i.test(text)) return 'unavailable';
  return 'failed';
}

function buildYtdlpArgs({ url, dir, maxBytes, maxDuration, youtube }) {
  const fits = `[filesize<?${maxBytes}][filesize_approx<?${maxBytes}]`;
  const args = [
    '--no-playlist',
    '-I', '1', // post Instagram berisi banyak video: ambil yang pertama saja
    '--no-warnings',
    '--socket-timeout', '20',
    '--match-filter', `!is_live & duration <=? ${maxDuration}`,
    // Tanpa ffmpeg dan tanpa transcoding: hanya format satu file (video+audio) yang muat batas upload
    '-f', `b[ext=mp4]${fits}/b${fits}/w`,
    '--max-filesize', String(maxBytes),
    '--no-mtime',
    '--restrict-filenames',
    '-P', dir,
    '-o', '%(id)s.%(ext)s',
    '--print', 'after_move:%(filepath)j\t%(title)j\t%(uploader)j',
  ];
  // YouTube butuh JavaScript runtime untuk memecahkan signature; Node sudah ada, jadi pakai itu
  if (youtube) args.push('--js-runtimes', `node:${process.execPath}`, '--remote-components', 'ejs:github');
  args.push('--', url);
  return args;
}

function runYtdlp(bin, args, timeoutMs) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let spawnError = null;
    const child = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutMs);
    child.stdout.on('data', (d) => (stdout = (stdout + d).slice(-20_000)));
    child.stderr.on('data', (d) => (stderr = (stderr + d).slice(-20_000)));
    child.on('error', (err) => (spawnError = err));
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut, spawnError });
    });
  });
}

/**
 * Unduh video ke folder sementara, panggil onFile({ path, size, title, uploader }), lalu hapus foldernya apa pun hasilnya.
 * Mengembalikan {} kalau sukses atau { error, detail } kalau gagal.
 */
async function withVideo({ url, maxBytes, maxDuration, bin, timeoutMs }, onFile) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'botvideo-'));
  try {
    const youtube = /(^|\.)youtube\.com$|^youtu\.be$/.test(new URL(url).hostname);
    const run = await runYtdlp(bin, buildYtdlpArgs({ url, dir, maxBytes, maxDuration, youtube }), timeoutMs);
    if (run.spawnError) return { error: run.spawnError.code === 'ENOENT' ? 'missing_tool' : 'failed', detail: run.spawnError.message };
    if (run.timedOut) return { error: 'timeout' };

    const line = run.stdout.trim().split('\n').pop();
    if (run.code !== 0 || !line) return { error: classifyYtdlpError(`${run.stdout}\n${run.stderr}`), detail: run.stderr.slice(-500) };

    let filePath;
    let title;
    let uploader;
    try {
      [filePath, title, uploader] = line.split('\t').map((part) => JSON.parse(part));
    } catch {
      return { error: 'failed', detail: `output yt-dlp tidak terbaca: ${line.slice(0, 200)}` };
    }
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(dir + path.sep)) return { error: 'failed', detail: 'file di luar folder sementara' };

    const { size } = await fs.stat(resolved);
    if (size > maxBytes) return { error: 'too_big' };

    await onFile({ path: resolved, size, title: title || 'Video', uploader });
    return {};
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

/** Batasi proses berat yang jalan bersamaan; sisanya menunggu giliran. */
function createLimiter(max) {
  let active = 0;
  const queue = [];
  const next = () => {
    if (active >= max || queue.length === 0) return;
    active += 1;
    const { task, resolve, reject } = queue.shift();
    task()
      .then(resolve, reject)
      .finally(() => {
        active -= 1;
        next();
      });
  };
  return {
    run(task) {
      return new Promise((resolve, reject) => {
        queue.push({ task, resolve, reject });
        next();
      });
    },
    get pending() {
      return queue.length;
    },
    get active() {
      return active;
    },
  };
}

module.exports = { validateVideoUrl, classifyYtdlpError, buildYtdlpArgs, withVideo, createLimiter };
