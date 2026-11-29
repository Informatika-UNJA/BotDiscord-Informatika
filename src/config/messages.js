/**
 * =========================================================
 *  PUSAT KONTEN & TAMPILAN BOT
 * =========================================================
 *  Semua teks embed yang ditampilkan bot dikumpulkan di sini
 *  supaya gampang diedit tanpa perlu utak-atik logika lain.
 * =========================================================
 */

const COLORS = {
  primary: 0x5865f2, // blurple — identitas utama bot
  success: 0x57f287,
  danger: 0xed4245,
  warning: 0xfee75c,
  info: 0x2b2d31,
  leave: 0x99aab5,
};

// Footer standar di semua balasan bot. Embed: setFooter, teks biasa: baris "-# ..." di akhir.
const FOOTER_TEXT = '© Muhammad Aziz Syah Dani 2026';

// Palet preset warna pengumuman (/pengumuman ... warna)
const ANNOUNCE_COLORS = {
  info: COLORS.primary,
  penting: COLORS.danger,
  tugas: 0xf0b232,
  event: 0x9b59b6,
  sukses: COLORS.success,
  peringatan: COLORS.warning,
};

const BRAND = {
  serverName: 'Discord Informatika Universitas Jambi',
  footerText: 'Informatika UNJA',
};

// ---------------------------------------------------------
//  PANEL VERIFIKASI (#verify)
// ---------------------------------------------------------
const VERIFY_PANEL = {
  title: '📋 Verifikasi Anggota Informatika UNJA',
  description:
    'Halo, selamat datang! Biar dapat akses penuh dan role yang pas ' +
    '(role angkatan, kabinet, dan lainnya), kamu **wajib** ' +
    'verifikasi identitas akademik dulu\n\n' +
    'Klik tombol **"Verifikasi Sekarang"** di bawah, lalu isi datamu sesuai ketentuan ini',
  rulesFieldName: '📌 Ketentuan pengisian data',
  rulesFieldValue:
    '**1.** Isi **Nama Lengkap** sesuai data akademik, setiap awal kata **wajib** pakai **Huruf Kapital**\n' +
    '> Contoh: `Muhammad Aziz Syah Dani`\n\n' +
    '**2.** Isi **NIM** (Nomor Induk Mahasiswa) pakai **HURUF KAPITAL** semua, tanpa spasi\n' +
    '> Contoh: `F1E323001`\n\n' +
    '**3.** Nama dan NIM harus **sama persis** dengan data di sistem program studi\n\n' +
    '**4.** Satu NIM cuma bisa dipakai untuk **satu akun Discord**\n\n' +
    '⚠️ Data yang formatnya salah atau tidak cocok dengan database bakal **otomatis ditolak**',
  buttonLabel: 'Verifikasi Sekarang',
  footer: 'Verifikasi otomatis • Informatika UNJA',
};

const VERIFY_MODAL = {
  title: 'Form Verifikasi Anggota',
  namaLabel: 'Nama Lengkap (contoh: Muhammad Rizky Pratama)',
  namaPlaceholder: 'Muhammad Rizky Pratama',
  nimLabel: 'NIM, huruf kapital semua (contoh: F1E323001)',
  nimPlaceholder: 'F1E323001',
};

const VERIFY_RESULT = {
  invalidFormatTitle: '❌ Format datanya belum sesuai',
  invalidFormatDesc:
    'Data yang kamu isi belum sesuai ketentuan penulisan\n\n' +
    '• **Nama Lengkap** cuma boleh berisi huruf, spasi, titik (.), tanda hubung (-), dan apostrof (contoh: `Muhammad Rizky Pratama`)\n' +
    '• **NIM** harus ditulis **HURUF KAPITAL** semua (contoh: `F1E323001`)\n\n' +
    'Klik tombol verifikasi lagi, lalu perbaiki datanya ya',

  notFoundTitle: '❌ Datanya tidak ditemukan',
  notFoundDesc:
    'NIM yang kamu isi tidak ada di database mahasiswa Informatika UNJA\n' +
    'Kalau kamu yakin datanya benar, hubungi pengurus atau admin server supaya dicek',

  mismatchTitle: '❌ Nama dan NIM tidak cocok',
  mismatchDesc:
    'NIM-nya ketemu, tapi Nama Lengkap yang kamu isi beda dengan data yang terdaftar\n' +
    'Cek lagi penulisan namamu supaya sama persis dengan data akademik, lalu coba lagi',

  alreadyVerifiedSelfTitle: 'ℹ️ Kamu sudah terverifikasi',
  alreadyVerifiedSelfDesc: 'Akun Discord kamu sudah terverifikasi sebagai **{nama}** ({nim})',

  nimTakenTitle: '❌ NIM sudah dipakai',
  nimTakenDesc:
    'NIM ini sudah lebih dulu dipakai verifikasi oleh akun Discord lain\n' +
    'Kalau ini keliru atau kamu ganti akun, hubungi admin server ya',

  successTitle: '✅ Verifikasi berhasil!',
  successDescBase: 'Selamat datang secara resmi, **{nama}**! Identitas kamu sudah terverifikasi',
  successFooter: 'Terverifikasi otomatis oleh sistem Informatika UNJA',
};

// ---------------------------------------------------------
//  AUTO WELCOMER & LEAVER
// ---------------------------------------------------------
const WELCOME = {
  title: 'Welcome to Informatika UNJA! 🎉',
  field: 'Senang lihat kamu gabung di sini. Semoga betah, cepat kenal teman-teman baru, dan nikmati komunitasnya',
  descriptionTemplate: 'Halo {member}, makasih sudah gabung!',
  footerTemplate: 'Anggota ke-{count} • Informatika UNJA',
};

const LEAVE = {
  title: 'Goodbye, thanks for stopping by! 👋',
  field: 'Makasih sudah jadi bagian dari komunitas kami. Sukses terus di mana pun kamu berada!',
  descriptionTemplate: '**{tag}** sudah keluar dari server 👋',
  footerTemplate: 'Sekarang ada {count} anggota • Informatika UNJA',
};

// ---------------------------------------------------------
//  KOMTING
// ---------------------------------------------------------
const KOMTING = {
  categoryPrefix: '🗳️',
  channelPrefix: 'Ruang',
  // Dua voice channel ini SELALU dibuat di setiap sesi, di luar jumlah "Ruang" yang diinput admin.
  fixedMainChannelName: 'Pemilihan Komting & Wakomting',
  fixedWaitingRoomName: 'Ruang Tunggu',
  successTitle: '✅ Voice channel pemilihan komting siap',
  successDescTemplate:
    'Berhasil bikin **{total} voice channel** untuk **{label}** ' +
    '({jumlah} ruang pemilihan + 2 channel tetap)\n' +
    'Cuma anggota dengan akses yang ditentukan yang bisa lihat dan masuk ke channel ini',
  closeSuccessTitle: '🗑️ Sesi pemilihan komting ditutup',
  closeSuccessDesc: 'Semua voice channel dan kategori di sesi ini sudah dihapus',
  noSessionTitle: 'ℹ️ Tidak ada sesi aktif',
  noSessionDesc: 'Belum ada sesi pemilihan komting yang masih terbuka di server ini',
};

// ---------------------------------------------------------
//  PENGUMUMAN (announcement & polling)
// ---------------------------------------------------------
const ANNOUNCEMENT = {
  authorName: 'Informatika Universitas Jambi',
  color: COLORS.primary,
  // Emoji default untuk opsi polling 1-10, tampil ala pilihan ganda ujian ✨
  pollDefaultEmojis: ['🇦', '🇧', '🇨', '🇩', '🇪', '🇫', '🇬', '🇭', '🇮', '🇯'],
};

module.exports = {
  COLORS,
  FOOTER_TEXT,
  ANNOUNCE_COLORS,
  BRAND,
  VERIFY_PANEL,
  VERIFY_MODAL,
  VERIFY_RESULT,
  WELCOME,
  LEAVE,
  KOMTING,
  ANNOUNCEMENT,
};
