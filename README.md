# Bot Discord Informatika UNJA

Bot Discord untuk server Informatika Universitas Jambi. Dibuat dengan [discord.js v14](https://discord.js.org/) dan database SQLite.

Isinya:

* Verifikasi mahasiswa lewat form (Nama dan NIM dicocokkan ke database), lalu role angkatan atau jabatan diberikan otomatis
* Pemilihan komting: admin bisa bikin voice channel privat dalam sekali perintah
* Pesan welcome dan leave otomatis
* Pengumuman bergaya embed (pakai preview dan template) dan polling native Discord
* Command moderasi: mute, kick, ban, warn, purge, lock, dan lainnya
* 10 game dan hiburan untuk komunitas
* `/video` untuk mengubah link TikTok, YouTube, atau Instagram jadi video di Discord
* Status bot yang berganti-ganti, plus `/help` yang menyusun daftar command sendiri

Hampir semua teks bot ada di folder `src/config`, jadi kata-katanya bisa diganti tanpa menyentuh logika program.

## Struktur folder

```
├── assets/
│   └── help-banner.png        # gambar di bawah /help (boleh diganti)
├── src/
│   ├── index.js               # titik masuk bot
│   ├── deploy-commands.js     # daftarkan slash command ke Discord
│   ├── config/
│   │   ├── config.js          # baca .env
│   │   ├── messages.js        # teks verifikasi, welcome, komting, warna, footer
│   │   ├── status.js          # daftar teks status bot
│   │   ├── fun.js             # soal trivia, kuis kode, 8ball, wyr, alasan
│   │   └── gifs.js            # GIF untuk pesan kick dan ban
│   ├── database/              # koneksi SQLite dan query
│   ├── utils/                 # helper (embed, izin admin, moderasi, video, game, status)
│   ├── handlers/              # loader command dan logika verifikasi
│   ├── events/                # ready, interactionCreate, welcome, leave
│   └── commands/              # satu folder = satu kategori di /help
│       ├── umum/              # /help, /ping
│       ├── fun/               # 10 command fun
│       ├── video/             # /video
│       ├── moderasi/          # 14 command moderasi
│       ├── pengumuman/        # /pengumuman
│       ├── status/            # /status
│       ├── verifikasi/        # /verifikasi, /verify
│       ├── mahasiswa/         # /mahasiswa
│       ├── role/              # /role-mapping
│       ├── pengaturan/        # /pengaturan
│       └── komting/           # /komting
├── test/                      # test otomatis (npm test)
├── data/                      # bot.sqlite dibuat otomatis di sini
├── .env.example
└── package.json
```

## Cara pasang

### 1. Yang perlu disiapkan

* Node.js 22 atau lebih baru
* Aplikasi bot di [Discord Developer Portal](https://discord.com/developers/applications)

### 2. Atur aplikasi bot

1. Buka Developer Portal, klik New Application
2. Di tab Bot, klik Reset Token. Itu `DISCORD_TOKEN` kamu
3. Masih di tab Bot, bagian Privileged Gateway Intents, nyalakan **Server Members Intent** (dipakai welcome, leave, dan pemberian role). Presence Intent tidak perlu
4. Catat Application ID di tab General Information sebagai `CLIENT_ID`
5. Undang bot ke server pakai link ini (ganti `CLIENT_ID`):
   ```
   https://discord.com/api/oauth2/authorize?client_id=CLIENT_ID&permissions=268561552&scope=bot%20applications.commands
   ```
   Permission itu mencakup Manage Roles, Manage Channels, Manage Nicknames, Send Messages, Embed Links, dan Connect. Untuk command moderasi, tambahkan juga Kick Members, Ban Members, Moderate Members (timeout), Manage Messages, dan Read Message History lewat Server Settings > Roles > role bot

### 3. Install dan isi .env

```bash
npm install
cp .env.example .env
```

| Variabel | Wajib | Isinya |
|---|---|---|
| `DISCORD_TOKEN` | ya | Token bot |
| `CLIENT_ID` | ya | Application ID |
| `GUILD_ID` | disarankan | ID server, supaya command langsung muncul |
| `ADMIN_ROLE_ID` | tidak | ID role ADMIN IF (lihat bagian akses admin) |
| `VERIFIED_ROLE_ID` | tidak | Role dasar setelah verifikasi, bisa juga lewat `/pengaturan verified-role` |
| `NETRAL_ROLE_ID` | tidak | Role yang dicabut setelah verifikasi. Kosong = cari role bernama "Netral" |
| `DATABASE_PATH` | tidak | Default `./data/bot.sqlite` |
| `MOD_LOG_CHANNEL_ID` | tidak | Channel log moderasi. Kosong = tanpa log |
| `STATUS_INTERVAL_SECONDS` | tidak | Jeda ganti status, default 30, minimal 15 |
| `COUNTDOWN_DATE` | tidak | Tanggal hitung mundur di status, format `2026-12-15` |
| `COUNTDOWN_LABEL` | tidak | Nama acaranya, default `UAS` |
| `HIMPUNAN_URL` | tidak | Link website himpunan di `/help`, default `https://hmifunja.my.id` |
| `YTDLP_PATH` | tidak | Lokasi file yt-dlp untuk `/video`, default `yt-dlp` |
| `VIDEO_MAX_DURATION_SECONDS` | tidak | Durasi maksimal video, default 180 |
| `VIDEO_COOLDOWN_SECONDS` | tidak | Jeda antar `/video` per orang, default 60 |
| `VIDEO_MAX_CONCURRENT` | tidak | Unduhan bersamaan, 1 atau 2, default 1 |
| `VIDEO_TIMEOUT_SECONDS` | tidak | Batas waktu satu unduhan, 30 sampai 240, default 240 |

### 4. Daftarkan command dan jalankan

```bash
npm run deploy    # daftarkan command ke server GUILD_ID (langsung muncul)
npm start
```

`npm run deploy` cuma mengirim daftar command ke Discord lewat REST, tidak menyalakan bot. Jadi aman dijalankan dari laptop walaupun bot yang asli sedang jalan di hosting. Jalankan ulang setiap kali ada command atau opsi yang berubah.

Alternatif lewat Docker: `docker compose up -d --build`. Database tersimpan di folder `./data`.

## Akses admin

Command admin bisa dipakai oleh:

* owner server
* member yang punya permission Administrator
* member yang punya role ADMIN IF. Role ini dicari berurutan dari `/pengaturan admin-role`, lalu `ADMIN_ROLE_ID` di `.env`, lalu role yang namanya persis `ADMIN IF`

Cek ini ada di satu tempat (`src/utils/permissions.js`) dan dipakai semua command admin, lama dan baru. Command lama (`/mahasiswa`, `/komting`, `/pengumuman`, `/role-mapping`, `/pengaturan`, `/verifikasi`) masih memakai default permission Discord seperti sebelumnya, jadi pemegang ADMIN IF yang tidak punya izin seperti Manage Roles mungkin tidak melihat command itu di menu. Kalau perlu, atur di Server Settings > Integrations > nama bot. Command baru tidak memakai default permission, jadi pemegang ADMIN IF tetap bisa memakainya.

## Daftar command

`/help` menampilkan daftar ini langsung di Discord, dan bagian admin hanya muncul untuk admin.

### Umum

| Command | Fungsi |
|---|---|
| `/help` | Daftar command yang bisa kamu pakai |
| `/ping` | Cek bot masih hidup dan kecepatan responsnya |
| `/verify` | Buka form verifikasi mahasiswa |

### Fun

| Command | Fungsi |
|---|---|
| `/8ball pertanyaan` | Bola ajaib menjawab pertanyaanmu, ada tombol tanya lagi |
| `/coinflip [tebakan]` | Lempar koin, boleh sambil menebak |
| `/roll [dadu]` | Lempar dadu, contoh `2d6` atau `d20` |
| `/rps [lawan]` | Batu gunting kertas lawan bot, atau tantang member (harus diterima dulu) |
| `/tictactoe lawan` | Tic tac toe lawan member, giliran lewat tombol |
| `/trivia` | Kuis pengetahuan umum dan teknologi, 20 detik |
| `/tebakangka` | Tebak angka 1 sampai 100 dalam 7 kesempatan |
| `/wyr` | Would you rather, semua orang bisa voting selama 1 menit |
| `/tebakoutput` | Kuis coding: tebak output kode JavaScript atau Python |
| `/alasan` | Generator alasan kocak telat kumpul tugas |

Setiap command punya cooldown per orang. Tombol hanya bisa ditekan pemain yang terlibat, dan dimatikan saat game selesai atau waktunya habis. Skor tidak disimpan. Kalau bot restart di tengah game, tombol lama akan dibalas dengan pesan untuk mulai lagi.

### Video

| Command | Fungsi |
|---|---|
| `/video` | Muncul form untuk menempel link TikTok, YouTube (termasuk Shorts), atau Instagram (Reels dan post). Bot mengunduh lalu mengirim videonya sebagai lampiran |

Penjelasan lengkapnya ada di bagian `/video` di bawah.

### Moderasi (admin)

| Command | Fungsi |
|---|---|
| `/mute user durasi [alasan]` | Timeout bawaan Discord. Durasi seperti `10m`, `2h`, `1d`, `1h30m`, maksimal 28 hari |
| `/unmute user [alasan]` | Cabut timeout |
| `/kick user [alasan]` | Keluarkan member, DM dulu ke orangnya plus GIF |
| `/ban user [alasan] [hapus_pesan]` | Ban user, tetap bisa walau orangnya sudah keluar |
| `/unban user_id [alasan]` | Cabut ban pakai ID user |
| `/warn user alasan` | Beri peringatan tercatat |
| `/warnings user` | Lihat riwayat peringatan (10 terbaru) |
| `/clearwarns user [alasan]` | Hapus semua peringatan user |
| `/purge jumlah [alasan]` | Hapus 1 sampai 100 pesan terakhir. Discord cuma mengizinkan pesan di bawah 14 hari |
| `/slowmode durasi [channel] [alasan]` | Atur jeda kirim pesan, maksimal 6 jam. `0` atau `off` untuk mematikan |
| `/lock [channel] [alasan]` | Kunci channel untuk member biasa |
| `/unlock [channel] [alasan]` | Buka lagi channel yang dikunci |
| `/nick user [nama] [alasan]` | Ganti atau reset nickname |
| `/role tambah` atau `/role cabut` | Tambah atau cabut role member |

Aturan yang selalu dicek:

* Target tidak boleh diri sendiri, bot ini, atau owner server
* Role tertinggi pemakai dan role bot harus di atas target (owner server dikecualikan untuk sisi pemakai)
* Izin bot dicek dulu sebelum aksi jalan
* Member yang punya Administrator tidak bisa di-timeout, dan bot akan bilang begitu
* `/role` menolak role yang posisinya sama atau di atas role tertinggi pemakai atau bot, role @everyone, role milik integrasi, dan role yang punya izin yang tidak dimiliki pemakainya. Jadi command ini tidak bisa dipakai menaikkan hak akses sendiri

Alasan ikut tercatat di audit log Discord bersama nama moderatornya. Kalau `MOD_LOG_CHANNEL_ID` diisi, setiap aksi juga dikirim ke channel itu.

GIF untuk kick dan ban diambil acak dari `src/config/gifs.js`. Untuk mengganti, buka GIF di giphy.com, klik Share, Copy GIF Link, lalu tempel di file itu.

### Pengumuman dan polling (admin)

| Command | Fungsi |
|---|---|
| `/pengumuman kirim` | Pengumuman bergaya embed |
| `/pengumuman template jenis` | Tulis pengumuman lewat form: Info, Penting, Tugas/Deadline, atau Event |
| `/pengumuman polling` | Polling native Discord, 2 sampai 10 opsi |

Opsi `/pengumuman kirim` yang lama masih ada dan jalan seperti biasa (`judul`, `pesan`, `channel`, `gambar`, `tag_everyone`). Opsi tambahannya semua opsional:

* `warna` (preset info, penting, tugas, event, sukses, peringatan) atau `warna_hex` seperti `#5865F2`
* `thumbnail` untuk gambar kecil di pojok, `gambar` jadi banner di bawah
* `mention_role` supaya cuma role itu yang kena ping. `@everyone` hanya kena kalau `tag_everyone` diisi `true`
* `tombol_label` dan `tombol_url` untuk tombol link
* `preview` (default `true`): bot menampilkan preview yang hanya terlihat olehmu, dengan tombol Kirim dan Batal. Isi `false` kalau mau langsung kirim seperti dulu

Isi pesan boleh pakai markdown. Ketik `\n` untuk baris baru, atau pakai `/pengumuman template` yang form-nya bisa multi baris. Template Tugas punya kolom mata kuliah, deadline, dan link. Template Event punya kolom tanggal, tempat, dan link.

Polling tetap memakai poll native Discord. Hasil live (bar, persen, total suara), ganti pilihan, dan penutupan otomatis diurus Discord, jadi tetap jalan walaupun bot restart. Di bawah polling ada tombol Tutup polling yang hanya bisa dipakai pembuatnya atau admin. Setelah polling selesai, Discord sendiri yang memposting rekap hasilnya. `durasi_jam` default 24 jam, maksimal 720 jam.

Supaya tag `@everyone` atau role benar-benar mengirim notifikasi, bot perlu izin Mention @everyone, @here, and All Roles.

### Status (admin)

| Command | Fungsi |
|---|---|
| `/status mode` | Ganti mode bot: Online, Idle, atau Do Not Disturb. Tetap dipakai walau bot restart |

Teks status berganti tiap 30 detik (bisa diatur lewat `STATUS_INTERVAL_SECONDS`). Urutannya ada di `src/config/status.js`:

1. Informatika UNJA | Since 2023
2. Watching {count_user} online!
3. Informatika on top!
4. Don't forget
5. to finish your
6. Assignments!

Setelah itu ada jumlah anggota, sapaan sesuai jam WIB, hitung mundur ke `COUNTDOWN_DATE`, "Coba /command" acak, lama bot menyala, dan tips singkat. Mau tambah teks? Tambah baris di `texts`. Placeholder yang tersedia dijelaskan di bagian atas file itu.

Status memakai tipe Custom, jadi teksnya tampil apa adanya tanpa tambahan "Watching" di depan. `{count_user}` diambil dari angka perkiraan member online yang disediakan Discord (`approximate_presence_count`). Cara ini tidak butuh Presence Intent. Angkanya diperbarui tiap 5 menit, bukan tiap ganti status.

### Verifikasi, data mahasiswa, komting, pengaturan

| Command | Akses | Fungsi |
|---|---|---|
| `/verifikasi setup [channel]` | admin | Pasang panel verifikasi dengan tombol |
| `/verifikasi hapus [user] [nim] [cabut_role]` | admin | Lepas status verifikasi seseorang |
| `/mahasiswa tambah, hapus, cari, list, import` | admin | Kelola data mahasiswa |
| `/role-mapping set, hapus, list` | admin | Hubungkan angkatan atau jabatan dengan role |
| `/komting setup, tutup, list` | admin | Voice channel pemilihan komting |
| `/pengaturan welcome-channel, verified-role, admin-role, lihat` | admin | Pengaturan umum |

## Alur verifikasi

```mermaid
flowchart TD
    A[Admin jalankan /verifikasi setup di #verify] --> B[Bot kirim panel + tombol Verifikasi Sekarang]
    B --> C[Mahasiswa klik tombol]
    C --> D[Form muncul: Nama Lengkap dan NIM]
    D --> E{Format valid?}
    E -- Tidak --> F[Ditolak: perbaiki format]
    E -- Ya --> G{NIM ada di database?}
    G -- Tidak --> H[Ditolak: data tidak ditemukan]
    G -- Ya --> I{Nama cocok?}
    I -- Tidak --> J[Ditolak: nama dan NIM tidak cocok]
    I -- Ya --> K{NIM sudah dipakai akun lain?}
    K -- Ya --> L[Ditolak: NIM sudah dipakai]
    K -- Tidak --> M[Role angkatan, jabatan, dan role dasar diberikan]
    M --> N[Data verifikasi disimpan]
```

Bot tidak menebak role dari pola NIM. Setiap mahasiswa didaftarkan admin ke database (manual atau impor CSV) lengkap dengan angkatan dan jabatan, jadi role-nya sesuai data program studi.

Langkah pertama kali:

1. Masukkan data mahasiswa (`/mahasiswa tambah` atau `/mahasiswa import`)
2. Hubungkan tiap angkatan dan jabatan ke role lewat `/role-mapping set`
3. Opsional: atur role dasar untuk semua yang lolos verifikasi lewat `/pengaturan verified-role`
4. Jalankan `/verifikasi setup` di channel #verify

Setelah verifikasi berhasil, role Netral otomatis dicabut. Pastikan role bot ada di atas role Netral di Server Settings > Roles.

`/verifikasi hapus` dipakai kalau ada anggota yang minta akun Discord-nya dilepas dari NIM, misalnya ganti akun. Data di tabel `verified_members` dihapus dan role hasil verifikasi ikut dicabut (kalau `cabut_role` dibiarkan `true` dan orangnya masih di server). Data mahasiswanya tetap ada, jadi orang itu bisa verifikasi ulang kapan saja. Bedanya dengan `/mahasiswa hapus`: command itu menghapus data mahasiswanya juga, jadi NIM tersebut tidak bisa dipakai verifikasi sampai datanya ditambahkan lagi.

Format CSV untuk `/mahasiswa import`:

```csv
nim,nama_lengkap,angkatan,jabatan
G1A024001,Ahmad Fadillah,2024,
G1A024002,Siti Nur Aisyah,2024,Kabinet
```

Kolom `jabatan` boleh kosong. NIM yang sudah ada akan diperbarui, tidak dobel.

### Komting

```
/komting setup jumlah:3 akses:@Angkatan24 label:"Pemilihan Komting 2024"
```

Bot membuat satu kategori berisi channel tetap Pemilihan Komting & Wakomting dan Ruang Tunggu, ditambah Ruang 1 sampai Ruang N sesuai `jumlah`. Semuanya privat untuk role `akses`, admin, dan anggota di opsi `tambahan`. Opsi `terlihat:true` membuat channel tetap kelihatan tapi hanya yang berhak yang bisa masuk. `/komting tutup` menghapus kategori dan semua channel-nya, `/komting list` menampilkan sesi yang masih aktif.

### Welcome dan leave

Setelah `/pengaturan welcome-channel` diatur, bot mengirim embed saat ada member masuk atau keluar di channel yang sama. Teksnya ada di `WELCOME` dan `LEAVE` di `src/config/messages.js`.

## /video

Alurnya: jalankan `/video`, tempel link di form, lalu bot mengunduh dan mengirim video sebagai lampiran beserta embed kecil (judul, sumber, siapa yang minta). Kalau ada masalah, bot membalas pesan yang hanya terlihat oleh peminta, dengan alasan yang spesifik: link tidak valid, platform belum didukung, video privat atau dibatasi, terlalu panjang, terlalu besar, atau diblokir platform.

Batasan dan keamanannya:

* Hanya link `https://` dari tiktok.com, vt.tiktok.com, vm.tiktok.com, youtube.com, youtu.be, dan instagram.com. IP, localhost, port, dan link berisi username/password ditolak
* yt-dlp dijalankan dengan daftar argumen, bukan lewat shell
* Tanpa ffmpeg dan tanpa kompresi. Bot memilih format satu file yang ukurannya muat batas upload server. Kalau tidak ada yang muat, bot bilang videonya terlalu besar
* Batas upload diambil dari Discord sendiri untuk setiap permintaan (dipengaruhi level boost), dengan cadangan 20 MB sesuai dokumentasi Discord
* Satu unduhan dalam satu waktu (bisa dinaikkan jadi 2), maksimal 2 orang mengantre, cooldown 60 detik per orang
* File sementara selalu dihapus setelah selesai, berhasil atau gagal

Supaya `/video` jalan, yt-dlp harus ada di server. Pilih salah satu:

* Kalau server punya Python 3.11 ke atas: unduh file `yt-dlp` (sekitar 3 MB) dari [rilis resmi yt-dlp](https://github.com/yt-dlp/yt-dlp/releases/latest), taruh di `bin/yt-dlp`, beri izin execute, lalu isi `YTDLP_PATH=./bin/yt-dlp`
* Kalau tidak ada Python: pakai `yt-dlp_linux` (berdiri sendiri, sekitar 39 MB) dengan cara yang sama. Di paket disk 250 MB ini cukup berat

Kalau yt-dlp belum ada, `/video` membalas bahwa fiturnya belum siap dan bot tetap jalan normal.

Catatan penting:

* YouTube dan Instagram sering memblokir IP server hosting atau minta login. Kalau itu terjadi, bot akan bilang "diblokir platform". Bot tidak memakai cookie atau akun
* Aturan pemakaian (AUP) fps.ms menyebut transcoding dan video sharing sebagai beban di luar peruntukan. Itu sebabnya fitur ini dibuat tanpa transcoding dan dengan batas ketat. Risiko pelanggaran aturan tetap ada, jadi sebaiknya minta izin tertulis ke support fps.ms
* Paket Always Free fps.ms (RAM 128 MB, disk 250 MB) sangat mepet untuk yt-dlp. Fitur ini belum teruji di sana
* Hak cipta video tetap milik pembuatnya. Setiap hasil `/video` membawa catatan untuk penggunaan pribadi

## Mengganti gambar /help

Gambar di bawah embed `/help` diambil dari `assets/help-banner.png` dan dilampirkan langsung ke balasan, jadi tidak bergantung pada link CDN yang bisa kedaluwarsa.

* Ukuran yang disarankan 1200 x 400 px (rasio 3:1), format PNG, di bawah 1 MB supaya cepat tampil
* Untuk mengganti, timpa file itu dengan nama yang sama. Bot tidak perlu restart karena file dibaca setiap kali `/help` dipanggil
* Kalau file dihapus, `/help` tetap tampil tanpa gambar

## Deploy ke fps.ms

1. Download dulu `data/bot.sqlite` dari server sebagai backup
2. Upload file yang berubah: folder `src`, folder `assets`, `package.json`, `package-lock.json`, `README.md`, `.env.example`. Folder `test` boleh ikut, tidak dipakai saat bot jalan
3. **Jangan** upload `node_modules`, `.npm`, `.git`, atau file zip berisi semua itu. fps.ms menjalankan `npm install` sendiri saat start
4. Tambahkan env baru di `.env` server kalau perlu (semuanya opsional)
5. Daftarkan ulang command: jalankan `npm run deploy` dari laptop dengan `.env` produksi. Ini cuma REST dan tidak menyalakan bot kedua
6. Restart server di panel fps.ms

Kalau console menunjukkan `Error: Cannot find module './lib/web/cache/cachestorage'`, berarti `node_modules` di server tidak lengkap. Folder `node_modules/undici/lib/web/cache` yang seharusnya berisi file ternyata kosong. Hapus folder `node_modules` (dan `.npm` kalau ada) lewat File Manager, lalu restart supaya fps.ms meng-install ulang.

## Database

| Tabel | Isi |
|---|---|
| `students` | Data mahasiswa: nim, nama_lengkap, angkatan, jabatan |
| `verified_members` | Pasangan akun Discord dan NIM yang sudah lolos verifikasi |
| `role_mappings` | Angkatan atau jabatan ke role Discord |
| `guild_settings` | Channel welcome, channel verifikasi, role admin, role terverifikasi |
| `komting_sessions` | Riwayat sesi pemilihan komting |
| `warnings` | Riwayat `/warn` (baru) |
| `bot_state` | Mode status bot dari `/status` (baru) |

Tabel baru dibuat otomatis saat bot start (`CREATE TABLE IF NOT EXISTS`). Tabel lama tidak diubah. Backup cukup dengan menyalin file `.sqlite`.

## Test

```bash
npm test
```

Test memakai test runner bawaan Node, tanpa dependensi tambahan. Yang dicek antara lain footer, cek admin, aturan target dan role moderasi, parser durasi, validasi link video, rotasi status, `/help`, dan validitas semua definisi command. Jawaban kuis `/tebakoutput` juga diuji dengan benar-benar menjalankan kodenya.

## Troubleshooting

| Masalah | Solusinya |
|---|---|
| Command tidak muncul atau tidak merespons | Jalankan `npm run deploy` lagi, pastikan bot online dan `GUILD_ID` benar |
| Role tidak diberikan saat verifikasi | Role hasil `/role-mapping` harus di bawah role bot di Server Settings > Roles |
| Welcome dan leave tidak muncul | Jalankan `/pengaturan welcome-channel` dan pastikan Server Members Intent menyala |
| Command moderasi bilang "Bot belum punya izin ..." | Tambahkan izin yang disebut ke role bot |
| Command admin ditolak padahal admin | Pastikan punya role ADMIN IF (lihat bagian akses admin) atau permission Administrator |
| `Cannot find module './lib/web/cache/cachestorage'` | `node_modules` tidak lengkap, lihat bagian deploy |
| `/video` bilang fiturnya belum siap | yt-dlp belum terpasang atau `YTDLP_PATH` salah |

## Kredit dan lisensi

* [discord.js](https://discord.js.org/) (Apache-2.0)
* [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) (MIT)
* [csv-parse](https://csv.js.org/parse/) (MIT)
* [dotenv](https://github.com/motdotla/dotenv) (BSD-2-Clause)
* [yt-dlp](https://github.com/yt-dlp/yt-dlp) (Unlicense), dipasang terpisah untuk `/video`
* GIF kick dan ban di-hosting [GIPHY](https://giphy.com). Hak ciptanya milik masing-masing pembuat
* Soal trivia, kuis kode, dan teks fun ditulis sendiri untuk bot ini

Proyek ini memakai lisensi MIT. Lihat [`LICENSE`](./LICENSE).
