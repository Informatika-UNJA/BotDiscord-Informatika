# Update Bot Discord: tambah fitur tanpa merusak yang sudah jalan

Ini instruksi kerja lengkap. Baca sampai habis sebelum mengubah apa pun, lalu kerjakan sesuai bagian "Urutan kerja".
Source file bot sudah ada di sesi ini (folder kerja atau lampiran). Baca sendiri dari sana dan jangan minta saya menjelaskan strukturnya.
Berkomunikasilah dengan saya dalam bahasa Indonesia, singkat dan langsung ke inti.

## 1. Peran dan tujuan

Kamu engineer senior yang membantu saya mengembangkan bot Discord buatan saya. Bot ini sudah berjalan di fps.ms dan hanya dipakai di satu server (tanpa invite publik).

Tugasmu menambah 7 fitur di bawah dengan satu prinsip: tambahkan, jangan bongkar. Command, opsi, env var, data, dan perilaku yang sudah ada harus tetap jalan seperti sekarang.

## 2. Skill yang dipakai

- `/superpowers`: ikuti alurnya (brainstorm, rencana, implementasi bertahap, verifikasi). Jangan bilang "selesai" tanpa bukti: output perintah, hasil test, atau checklist yang benar-benar dijalankan.
- `/scientific-critical-thinking`: perlakukan setiap asumsi sebagai hipotesis yang dicek, bukan fakta. Contohnya kemampuan dan batas fps.ms, batas Discord API, ketersediaan yt-dlp dan ffmpeg, intents, serta lisensi API atau dataset. Pisahkan fakta, asumsi, dan tebakan. Kalau ragu, cek dokumentasi resmi atau tanya saya.
- `/ponytail`: untuk semua kode baru, level default (full). Perubahan terkecil yang tuntas, tanpa abstraksi, dependensi, atau fitur cadangan yang tidak diminta. Validasi input dan keamanan tidak boleh dipangkas. Logika non-trivial (parser durasi, cek hierarki role, validasi URL) cukup satu test kecil atau assert.
- `/humanizer`: untuk semua teks yang dibaca user di Discord (lihat Fitur 4).

Kalau ada skill yang tidak tersedia di sesi ini, sebut di awal, lalu terapkan prinsipnya sendiri.

## 3. Mode kerja

Sesuaikan dengan akses yang kamu punya.

- **Ada shell dan git (mis. Claude Code):** kerja di branch baru, satu fitur per commit kecil, jalankan syntax check atau test yang tersedia. Jangan menjalankan bot dengan token produksi dari lokal: itu bentrok dengan instance di fps.ms dan membuat balasan ganda. Pakai token dan server uji kalau ada.
- **Hanya chat dengan file lampiran:** kamu tidak bisa menjalankan bot atau mengakses fps.ms. Keluarkan file yang berubah atau baru sebagai file utuh yang bisa diunduh, bukan potongan yang harus saya tempel sendiri (kalau tidak bisa membuat file, tulis file utuh dalam blok kode satu per satu). Kelompokkan per fitur dan beri langkah uji yang saya jalankan. Kalau satu balasan tidak cukup, selesaikan per fitur dan lanjut saat saya bilang "lanjut".
- **Di kedua mode:** baca file sebelum mengubahnya dan jangan menebak isi file yang belum kamu buka. Buka beberapa file sekaligus kalau saling lepas. Hapus file sementara atau skrip bantu buatanmu sebelum selesai. Kalau sesi terpotong, lanjutkan dari status terakhir (git log atau daftar file yang sudah kamu keluarkan) dan jangan mengulang fitur yang sudah selesai.

## 4. Urutan kerja

0. **Baca source.** Pelajari: bahasa dan library (plus versi), pola command handler dan cara register command, env var yang ada (termasuk `ADMIN_ROLE_ID`), penyimpanan data, intents aktif, implementasi "polling kirim" dan "pengumuman kirim", kode status atau presence, command yang sudah ada (termasuk kemungkinan `/help` atau `/status`), dan lokasi string pesan. Tulis ringkasan temuanmu (maks. 10 baris).
1. **Rencana dan satu ronde pertanyaan.** Per fitur: file yang disentuh, risiko, asumsi. Lalu kumpulkan semua yang kamu butuhkan dari saya dalam satu pesan: pertanyaan yang benar-benar memblokir (maks. 5) dan perintah uji fps.ms untuk fitur video (lihat Fitur 3, siap salin). Setelah saya menjawab, kerjakan sampai selesai tanpa berhenti lagi kecuali ada yang memblokir. Kalau tidak ada yang perlu ditanyakan, langsung lanjut.
2. **Implementasi**, satu fitur per langkah, dengan urutan: helper bersama (footer, embed, cek admin), Fitur 1 admin, Fitur 5 status, Fitur 6 pengumuman dan polling, Fitur 2 fun, Fitur 3 video, Fitur 7 `/help` (terakhir supaya semua command sudah ada).
3. **Tahap /humanizer** untuk teks lama (Fitur 4), sebagai langkah terpisah.
4. **Verifikasi dan serah terima** (lihat bagian akhir).

## 5. Aturan global

- **Additive.** Command baru di file baru. File lama diedit seminimal mungkin (cukup untuk mendaftarkan atau memakai helper). Jangan rename, hapus, atau refactor yang sudah jalan. Ikuti gaya kode, library, dan konvensi penamaan yang ada. Jangan ubah format data lama (polling, verifikasi); kalau skema harus berubah, buat yang kompatibel dan backup dulu. Jangan bikin abstraksi multi-server.
- **Footer di semua command**, lama dan baru, dengan teks persis: `© Muhammad Aziz Syah Dani 2026`. Kecil tapi tetap terbaca. Buat satu konstanta dan satu helper embed, lalu pakai di mana-mana. Embed: pakai footer embed (otomatis kecil). Balasan teks biasa atau pesan berisi file: tambahkan baris terakhir dengan format subtext Discord, yaitu `-# © Muhammad Aziz Syah Dani 2026`. Pesan error juga. Tanpa ikon atau gambar tambahan di footer.
- **Aman.** Jangan cetak atau commit token dan secret. Semua konfigurasi baru lewat env var dengan default aman, dicatat di `.env.example`.
- **Hemat resource.** fps.ms terbatas: jangan tahan file atau data besar di memori, hapus file sementara, batasi proses berat yang jalan bersamaan. Dependensi baru hanya kalau benar-benar perlu; sebut alasan, ukuran, dan apakah bisa terpasang di fps.ms (hindari build native kecuali terbukti bisa).
- **Interaksi Discord.** Operasi di atas 3 detik wajib defer. Error dijawab dengan pesan ephemeral yang jelas, bot tidak boleh crash. fps.ms bisa restart kapan saja: state penting (polling, tombol) harus tetap berfungsi setelah restart; game yang state-nya hilang cukup dijawab sopan, bukan error.
- **Batas embed Discord:** judul 256, deskripsi 4096, 25 field, total 6000 karakter. Potong dengan rapi.
- **Konflik dengan kode lama** (mis. nama command yang sama): jangan diam-diam memilih. Tulis konfliknya dan ambil opsi paling aman yang tidak merusak yang sudah jalan.
- **Di luar daftar:** jangan implementasi fitur di luar daftar ini. Ide tambahan cukup ditulis sebagai saran di akhir.

## Fitur 1: Command admin

- Boleh dipakai oleh member yang punya role `ADMIN_ROLE_ID` atau permission Administrator (owner server termasuk). Kalau `ADMIN_ROLE_ID` belum diset, berlaku Administrator saja.
- Satu helper cek akses dipakai semua command di bagian ini, dicek di dalam handler. Kalau kode lama sudah punya cek admin, selaraskan dengan itu supaya tidak ada dua versi. Jangan mengandalkan default permission command untuk menyembunyikannya: itu justru memblokir pemegang `ADMIN_ROLE_ID` yang tidak punya permission Administrator.
- Command (selengkap bot moderasi umumnya, sebanyak yang masuk akal): `/mute` (timeout bawaan Discord, durasi seperti 10m/2h/1d, maks 28 hari) dan `/unmute`, `/kick`, `/ban` dan `/unban`, `/warn`, `/warnings`, `/clearwarns`, `/purge` (1-100 pesan; Discord hanya menghapus pesan yang usianya kurang dari 14 hari), `/slowmode`, `/lock` dan `/unlock`, `/nick`, `/role` (tambah atau cabut). Semua punya opsi alasan yang ikut dikirim ke audit log Discord. Hanya untuk server, bukan DM.
- Setelah kick atau ban, kirim pesan bergaya "You are banned" plus GIF meme yang lucu tapi elegan. Kirim DM ke target sebelum aksi dijalankan (setelah itu DM biasanya gagal); kalau DM tertutup, cukup di channel. GIF diambil acak dari daftar URL yang sudah dikurasi di satu file konfigurasi (SFW, URL stabil, gampang saya ganti), bukan dari sumber bebas yang bisa memunculkan konten tidak pantas.
- Validasi: target bukan diri sendiri, bot, atau owner; hierarki role executor dan bot harus lebih tinggi dari target; cek permission bot lebih dulu; member ber-Administrator tidak bisa di-timeout (Discord menolak), beri pesan yang jelas. Untuk `/role`, role yang diberikan harus di bawah role tertinggi executor dan bot, supaya command ini tidak bisa dipakai menaikkan hak akses melebihi pemakainya.
- Setiap aksi dibalas embed ringkas (siapa, target, alasan, durasi). Catat juga ke channel log kalau `MOD_LOG_CHANNEL_ID` diisi (opsional).
- Data warn: pakai mekanisme penyimpanan yang sudah ada. Kalau belum ada, file JSON sederhana (tulis atomik), tanpa dependensi native.
- Selesai bila: user biasa ditolak, pemegang `ADMIN_ROLE_ID` berhasil, pemilik Administrator berhasil, target dengan role lebih tinggi ditolak dengan pesan jelas.

## Fitur 2: Command fun

- Tujuan: komunitas bisa main dan berinteraksi dengan bot. Pakai tombol, select menu, atau modal, bukan sekadar teks.
- Pilih 8-10, campuran solo, lawan member, dan grup. Kandidat: `/8ball`, `/coinflip`, `/roll`, `/rps`, `/tictactoe`, `/trivia` (mis. Open Trivia DB atau bank soal lokal), `/guess` (tebak angka), `/wyr` (would you rather), `/ship`, `/joke`, ditambah 1-2 bertema Informatika (kuis coding atau tebak output, generator alasan telat kumpul tugas). Boleh cari yang open source atau bikin sendiri; pilih yang ringan dan paling pas untuk komunitas.
- Aturan: cooldown per user; hanya pemain terkait yang bisa menekan tombol; tantangan ke member harus diterima dulu lewat tombol; tombol dinonaktifkan saat game selesai atau timeout; konten SFW; tanpa skor, ekonomi, atau database kecuali saya minta.
- Kalau memakai API atau dataset pihak ketiga: beri timeout dan fallback saat sumbernya down, cek lisensi dan syarat atribusi, lalu catat kreditnya di README. Jangan diklaim sebagai karya sendiri.

## Fitur 3: `/video` (link jadi video)

- Alur manual, tanpa deteksi link otomatis: user menjalankan `/video`, bot meminta link (mis. modal dengan satu kolom link), user mengirim link, bot memproses lalu memposting videonya. Video diunggah sebagai lampiran supaya bisa langsung ditonton dan diunduh di Discord.
- Target: TikTok, YouTube (termasuk Shorts), dan Instagram (Reels dan post). Platform lain yang otomatis didukung alatnya tidak perlu dikerjakan khusus. Pakai alat yang matang (mis. yt-dlp), jangan bikin scraper sendiri.
- Uji dulu sebelum menulis kodenya. Berikan perintah siap salin untuk saya jalankan di console fps.ms (bagian dari ronde pertanyaan di Urutan kerja langkah 1): apakah yt-dlp dan ffmpeg ada atau bisa dipasang, apakah akses internet ke tiap platform terbuka, apakah satu link contoh per platform berhasil diunduh, berapa batas RAM, CPU, dan disk, dan apakah aturan fps.ms mengizinkan beban semacam ini. Uji di komputer lokal tidak mewakili fps.ms (IP dan batas resource berbeda), jadi uji akhirnya tetap di console fps.ms. Platform yang gagal diuji jangan dijanjikan. YouTube dan Instagram sering memblokir IP hosting atau meminta login; laporkan temuannya dan sesuaikan fiturnya.
- Keamanan: validasi URL (hanya https, allowlist domain termasuk domain pendek seperti vt.tiktok.com dan youtu.be); jalankan proses lewat array argumen, bukan string shell; tolak IP, localhost, dan alamat internal.
- Batas: durasi maksimal (env, default wajar). Ukuran file harus muat di batas upload server. Batasnya bergantung level boost server, jadi ambil angka terbarunya dari dokumentasi atau API Discord, jangan hardcode dari ingatan. Kalau kebesaran, turunkan kualitas atau kompres; kalau tetap tidak muat, beri pesan jelas. Cooldown per user, maks 1-2 unduhan sekaligus (sisanya antre), file sementara selalu dihapus (finally).
- Hasil: video terlampir + embed kecil (judul, sumber, diminta oleh siapa) dengan footer. Pesan error spesifik: link tidak valid, platform belum didukung, video privat atau dibatasi, terlalu panjang, terlalu besar, diblokir platform. Tambahkan catatan singkat soal hak cipta dan penggunaan pribadi.

## Fitur 4: /humanizer untuk semua teks

- Cakupan: semua teks yang dibaca orang di semua file: balasan bot, judul dan deskripsi embed, pesan error, label tombol, template pengumuman dan polling, teks status, README bila ada. Jangan sentuh kode, komentar, nama variabel atau key, placeholder (`{user}`, `{count_user}`, dst.), format markdown, dan mention. Makna tidak boleh berubah dan jangan menambah fakta baru.
- Tujuan: terdengar seperti satu admin manusia yang menulis sendiri pesannya. Natural, konsisten, dan memakai bahasa yang sudah dipakai bot (jangan menerjemahkan massal). Buang ciri tulisan AI, termasuk versi bahasa Indonesianya: pembuka atau penutup basa-basi ("Tentu!", "Berikut adalah...", "Semoga membantu!"), kontras "bukan hanya X, tetapi juga Y", kalimat penutup yang cuma mengulang, daftar tiga-tiga yang dipaksakan, emoji berlebihan, nada terlalu heboh.
- Kalau perlu contoh gaya bahasa, masukkan ke ronde pertanyaan di Urutan kerja langkah 1.
- Lakukan sebagai langkah terpisah dan tunjukkan sekitar 10 contoh sebelum dan sesudah untuk saya cek. Teks baru dari fitur lain ditulis dengan gaya yang sama sejak awal.

## Fitur 5: Status berganti-ganti

- Putar status berurutan dan berulang. Urutan awal (jangan diubah):
  1. Informatika UNJA | Since 2023
  2. Watching {count_user} online!
  3. Informatika on top!
  4. Don't forget
  5. to finish your
  6. Assignments!

  Nomor 4-6 adalah satu kalimat yang tersambung lewat tiga status berurutan. Setelah itu tambahkan 4-6 teks dinamis atau interaktif, misalnya: jumlah member, sapaan sesuai jam (WIB), hitung mundur ke tanggal yang diatur lewat env (UAS atau deadline), "Coba /{command}" yang diambil acak dari daftar command asli bot, uptime, tips singkat. Semua di satu array konfigurasi yang gampang saya tambah sendiri.
- `{count_user}` = jumlah member online (kalau memungkinkan tanpa bot). Cek dulu apakah intent presence aktif. Kalau tidak, cari cara tanpa menambah privileged intent (mis. angka perkiraan dari data guild) dan jelaskan pilihannya. Cache angkanya, jangan fetch tiap ganti status.
- Interval default sekitar 30 detik (env), jangan di bawah 15 detik.
- `/status` (akses sama dengan command admin): pilih mode Online, Idle, atau Do Not Disturb. Mode disimpan supaya bertahan setelah restart, rotasi teks tetap jalan.
- Uji tampilan akhir di Discord (jangan sampai dobel seperti "Watching Watching ...") dan laporkan tipe aktivitas yang dipakai.

## Fitur 6: Embed profesional untuk "pengumuman kirim" dan "polling kirim"

- Baca implementasi yang ada dulu. Fitur lama tetap jalan; tambahan berupa opsi yang semuanya opsional.
- Pengumuman: judul, isi (baris baru dan markdown), warna (preset info, penting, tugas, event, sukses, peringatan, atau hex), banner, thumbnail, author (nama dan ikon server), timestamp, tombol link (label + URL), pilih channel tujuan, mention role atau everyone (pakai allowed mentions supaya hanya yang dipilih yang kena ping). Sebelum terkirim, tampilkan preview ephemeral dengan tombol Kirim dan Batal (modal untuk isi panjang). Template cepat: Info, Penting, Tugas/Deadline (mata kuliah, deadline, link), Event (tanggal, tempat).
- Polling: 2-10 opsi, pilih satu atau banyak, durasi dengan auto-tutup, hasil langsung berupa bar teks + persentase + total suara, satu user satu suara (boleh ganti), tombol tutup (pembuat atau admin), rekap akhir. Pakai mekanisme voting yang sudah ada kecuali ada alasan kuat; jelaskan trade-off sebelum menggantinya. Polling harus tetap hidup setelah bot restart (jadwal auto-tutup dijadwalkan ulang).
- Semua lewat helper embed yang sama: palet warna konsisten, plus footer.

## Fitur 7: `/help`

- Slash command `/help` dengan balasan embed. Balasannya ephemeral (hanya terlihat pemanggil) karena isinya menyesuaikan hak akses. Kalau `/help` sudah ada, perluas yang ada dan jangan bikin duplikat.
- Isi: daftar command yang ada beserta kegunaannya, dikelompokkan per kategori (mis. Umum, Fun, Video, Moderasi, Pengumuman dan Polling, Status). Satu baris per command: nama dan fungsinya dalam bahasa yang gampang dipahami. Command lama ikut tampil.
- Tampilkan hanya yang bisa dipakai pemanggil: bagian moderasi dan command admin lain hanya muncul untuk yang lolos cek admin (helper dari Fitur 1).
- Susun daftar otomatis dari definisi command yang sudah terdaftar (nama, deskripsi, kategori) supaya command baru langsung muncul tanpa edit manual. Kalau pola kode lama belum punya kategori, tambahkan satu pemetaan kecil di file `/help`; jangan ubah semua file command.
- Gambar di bagian bawah embed supaya terlihat keren, dan gampang saya ganti: file lokal (mis. `assets/help-banner.png`) yang dilampirkan ke balasan dan dirujuk lewat `attachment://`. Pilih file lokal, bukan link CDN Discord, karena link CDN bisa kedaluwarsa. Kalau file tidak ada, embed tetap tampil tanpa gambar dan tanpa error. Tulis di README atau catatan serah terima saran ukuran gambar dan cara menggantinya.
- Tautan teks ke website himpunan di dalam embed, ditulis sebagai hyperlink markdown (mis. "Kunjungi website himpunan") menuju `https://hmifunja.my.id`. Simpan URL-nya sebagai satu konstanta atau env var (`HIMPUNAN_URL`, default URL tersebut).
- Footer standar tetap dipakai (lihat Aturan global). Patuhi batas embed Discord; kalau daftar terlalu panjang untuk satu embed, pecah per kategori dengan select menu atau tombol, pilih yang paling sederhana.
- Selesai bila: member biasa tidak melihat command admin, admin melihatnya, command baru muncul tanpa edit manual, gambar tampil di bawah, dan link mengarah ke website himpunan.

## Fitur 8: Rapihkan semua tulisan tulisan

- Rapihkan semua tulisan yang sudah ada dan yang telah di buat atau yang akan di buat menggunakan skill /humanizer agar semua nya kelihatan rapi dan seperti orang yang sedang mengetik atau ngomong biar tidak kelihatan AI banget
- Dan rapihkan tata letak tulisan nya supaya rapih dan aesthetic hilangkan semua "-", dan "." yang bikin dia seperti AI banget.

## Serah terima

- Ringkasan perubahan per file, fitur yang sengaja tidak jadi (plus alasannya), dan keterbatasan yang ditemukan.
- Env var baru (lengkap dengan `.env.example`), dependensi baru, dan langkah deploy ke fps.ms: apa yang diunggah, perlu install atau register ulang command atau tidak, kapan restart.
- Checklist tes manual per command yang bisa saya jalankan di server, plus bukti verifikasi yang sudah kamu jalankan. Sebutkan terang-terangan apa yang belum terverifikasi.
- Cara rollback.
- README dan daftar command ikut diperbarui, termasuk cara mengganti gambar `/help`.
