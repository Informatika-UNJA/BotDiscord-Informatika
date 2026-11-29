// Teks status bot, tampil berurutan lalu mengulang dari atas.
// Enam baris pertama jangan diubah urutannya (baris 4 sampai 6 itu satu kalimat).
// Mau tambah? Cukup tambah baris baru di "texts". Placeholder yang bisa dipakai:
//   {count_user}  jumlah member yang sedang online (perkiraan dari Discord)
//   {members}     jumlah semua member server
//   {greeting}    sapaan sesuai jam WIB (lihat "greetings")
//   {countdown}   hitung mundur ke COUNTDOWN_DATE di .env (dilewati kalau kosong atau sudah lewat)
//   {command}     nama command acak dari bot ini
//   {uptime}      sudah berapa lama bot nyala
//   {tip}         satu tips acak dari "tips"
module.exports = {
  texts: [
    'Informatika UNJA | Since 2023',
    'Watching {count_user} online!',
    'Informatika on top!',
    "Don't forget",
    'to finish your',
    'Assignments!',
    '{members} anggota di server ini',
    '{greeting}',
    '{countdown}',
    'Coba /{command}',
    'Udah nyala {uptime}',
    '{tip}',
  ],

  greetings: {
    pagi: 'Selamat pagi, jangan lupa sarapan',
    siang: 'Selamat siang, tetap semangat kuliahnya',
    sore: 'Selamat sore, tugasnya aman?',
    malam: 'Selamat malam, jangan begadang terus',
  },

  tips: [
    'Tips: commit kecil tapi sering',
    'Tips: baca error message sampai habis',
    'Tips: backup tugas sebelum deadline',
    'Tips: istirahat 5 menit tiap 1 jam ngoding',
    'Tips: tanya di server kalau mentok',
  ],
};
