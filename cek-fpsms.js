// Skrip uji sekali jalan untuk server fps.ms. Bukan bagian dari bot, hapus setelah dipakai.
// Cara pakai ada di pesan Claude. Intinya: upload ke folder root bot, Startup > Main file = cek-fpsms.js,
// Start, tunggu tulisan SELESAI, salin semua output console, lalu kembalikan Main file ke src/index.js.

// Isi link contoh yang publik (boleh link pendek). Link yang kosong dilewati.
const LINKS = {
  youtube: 'https://www.youtube.com/watch?v=jNQXAC9IVRw', // "Me at the zoo", 19 detik
  shorts: '',
  tiktok: '',
  instagram: '',
};

const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');

const WORK = path.join(process.cwd(), '.cek-fpsms');
const mb = (b) => (Number.isFinite(b) ? `${(b / 1048576).toFixed(1)} MB` : '?');
const read = (p) => {
  try {
    return fs.readFileSync(p, 'utf8').trim();
  } catch {
    return null;
  }
};
const log = (...a) => console.log('[cek]', ...a);

function memInfo() {
  const v2 = read('/sys/fs/cgroup/memory.max');
  if (v2) return { limit: v2 === 'max' ? 'tanpa batas' : mb(+v2), now: () => +read('/sys/fs/cgroup/memory.current') };
  const v1 = read('/sys/fs/cgroup/memory/memory.limit_in_bytes');
  if (v1) return { limit: +v1 > 1e15 ? 'tanpa batas' : mb(+v1), now: () => +read('/sys/fs/cgroup/memory/memory.usage_in_bytes') };
  return { limit: 'tidak terbaca', now: () => NaN };
}

function cpuInfo() {
  const v2 = read('/sys/fs/cgroup/cpu.max');
  if (v2) {
    const [q, p] = v2.split(' ');
    return q === 'max' ? 'tanpa batas' : `${Math.round((q / p) * 100)}% dari 1 core`;
  }
  const q = read('/sys/fs/cgroup/cpu/cpu.cfs_quota_us');
  const p = read('/sys/fs/cgroup/cpu/cpu.cfs_period_us');
  if (q && p) return +q < 0 ? 'tanpa batas' : `${Math.round((q / p) * 100)}% dari 1 core`;
  return 'tidak terbaca';
}

function diskFree() {
  try {
    const s = fs.statfsSync(process.cwd());
    return s.bavail * s.bsize;
  } catch {
    return NaN;
  }
}

function dirSize(dir) {
  let total = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) total += dirSize(p);
    else if (e.isFile()) total += fs.statSync(p).size;
  }
  return total;
}

function tool(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: 15000 });
  if (r.error) return `TIDAK ADA (${r.error.code})`;
  return `${(r.stdout || r.stderr || '').split('\n')[0]}`.slice(0, 120);
}

async function net(url) {
  const t = Date.now();
  try {
    const res = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
      headers: { 'user-agent': 'Mozilla/5.0' },
    });
    return `HTTP ${res.status} (${Date.now() - t} ms)`;
  } catch (e) {
    return `GAGAL: ${e.cause?.code || e.message}`;
  }
}

function run(cmd, args, timeoutMs, mem) {
  return new Promise((resolve) => {
    const start = Date.now();
    let peak = mem.now() || 0;
    let minDisk = diskFree();
    let out = '';
    let err = '';
    const child = spawn(cmd, args, { cwd: WORK });
    const poll = setInterval(() => {
      const m = mem.now();
      if (m > peak) peak = m;
      const d = diskFree();
      if (d < minDisk) minDisk = d;
    }, 200);
    const kill = setTimeout(() => child.kill('SIGKILL'), timeoutMs);
    child.stdout.on('data', (d) => (out = (out + d).slice(-4000)));
    child.stderr.on('data', (d) => (err = (err + d).slice(-4000)));
    child.on('error', (e) => (err += `\n${e.message}`));
    child.on('close', (code, signal) => {
      clearInterval(poll);
      clearTimeout(kill);
      resolve({ code, signal, out, err, ms: Date.now() - start, peak, minDisk });
    });
  });
}

async function getYtDlp() {
  const inPath = spawnSync('yt-dlp', ['--version'], { encoding: 'utf8' });
  if (!inPath.error) return { cmd: 'yt-dlp', args: [], note: `sudah ada di PATH, versi ${inPath.stdout.trim()}` };

  const py = spawnSync('python3', ['-c', 'import sys;print(sys.version_info[:2]>=(3,11))'], { encoding: 'utf8' });
  const usePython = !py.error && py.stdout.trim() === 'True';
  const glibc = process.report?.getReport?.().header?.glibcVersionRuntime;
  const arm = process.arch === 'arm64';
  const asset = usePython
    ? 'yt-dlp'
    : `${glibc ? 'yt-dlp_linux' : 'yt-dlp_musllinux'}${arm ? '_aarch64' : ''}`;
  const url = `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${asset}`;
  const file = path.join(WORK, 'yt-dlp');

  log(`Mengunduh ${asset} sementara dari GitHub resmi yt-dlp...`);
  const res = await fetch(url, { signal: AbortSignal.timeout(120000) });
  if (!res.ok) throw new Error(`unduh ${asset} gagal: HTTP ${res.status}`);
  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(file));
  fs.chmodSync(file, 0o755);
  const size = fs.statSync(file).size;
  return usePython
    ? { cmd: 'python3', args: [file], note: `${asset} (butuh python3), ${mb(size)}` }
    : { cmd: file, args: [], note: `${asset} (berdiri sendiri), ${mb(size)}` };
}

async function main() {
  const mem = memInfo();
  log('=== 1. Sistem ===');
  log('Node', process.version, process.platform, process.arch);
  log('glibc:', process.report?.getReport?.().header?.glibcVersionRuntime || 'tidak ada (kemungkinan musl/Alpine)');
  log('Batas RAM container:', mem.limit, '| terpakai sekarang:', mb(mem.now()));
  log('Batas CPU:', cpuInfo());
  log('Disk kosong:', mb(diskFree()), '| ukuran folder bot:', mb(dirSize(process.cwd())));

  log('=== 2. Alat ===');
  for (const [cmd, args] of [
    ['yt-dlp', ['--version']],
    ['ffmpeg', ['-version']],
    ['python3', ['--version']],
    ['deno', ['--version']],
    ['curl', ['--version']],
    ['tar', ['--version']],
    ['xz', ['--version']],
  ]) {
    log(`${cmd}:`, tool(cmd, args));
  }

  log('=== 3. Akses internet ===');
  for (const url of [
    'https://www.youtube.com',
    'https://www.tiktok.com',
    'https://www.instagram.com',
    'https://github.com',
  ]) {
    log(url, '->', await net(url));
  }

  log('=== 4. Uji unduh per platform ===');
  fs.rmSync(WORK, { recursive: true, force: true });
  fs.mkdirSync(WORK, { recursive: true });
  try {
    const yt = await getYtDlp();
    log('yt-dlp:', yt.note);
    log('Disk kosong setelah ada yt-dlp:', mb(diskFree()));

    for (const [name, link] of Object.entries(LINKS)) {
      if (!link) {
        log(`${name}: dilewati (link kosong)`);
        continue;
      }
      const base = [
        ...yt.args,
        '--no-playlist',
        '--no-progress',
        '-f', 'b[filesize<?20M]/b/w',
        '--max-filesize', '50M',
        '-o', '%(id)s.%(ext)s',
        '--print', 'after_move:%(title).60s | durasi %(duration)s dtk | %(ext)s',
        '--no-simulate',
      ];
      const yt2 = name === 'youtube' || name === 'shorts' ? ['--js-runtimes', `node:${process.execPath}`, '--remote-components', 'ejs:github'] : [];
      let r = await run(yt.cmd, [...base, ...yt2, link], 180000, mem);
      if (/no such option/i.test(r.err)) r = await run(yt.cmd, [...base, link], 180000, mem);

      const files = fs.readdirSync(WORK).filter((f) => f !== 'yt-dlp');
      const size = files.reduce((s, f) => s + fs.statSync(path.join(WORK, f)).size, 0);
      const ok = r.code === 0 && files.length > 0;
      log(`${name}: ${ok ? 'BERHASIL' : 'GAGAL'} | ${(r.ms / 1000).toFixed(1)} dtk | file ${mb(size)} | puncak RAM container ${mb(r.peak)} | disk kosong terendah ${mb(r.minDisk)}${r.signal ? ` | dihentikan ${r.signal}` : ''}`);
      if (r.out.trim()) log(`${name} info: ${r.out.trim().split('\n').pop()}`);
      if (!ok) log(`${name} error (potongan terakhir):\n${r.err.trim().split('\n').slice(-6).join('\n')}`);
      for (const f of files) fs.rmSync(path.join(WORK, f), { force: true });
    }
  } catch (e) {
    log('Uji unduh berhenti:', e.message);
  } finally {
    fs.rmSync(WORK, { recursive: true, force: true });
    log('File sementara sudah dihapus. Disk kosong sekarang:', mb(diskFree()));
  }

  log('=== SELESAI. Salin semua baris [cek] di atas, lalu kembalikan Main file ke src/index.js ===');
}

main();
