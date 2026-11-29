const fs = require('node:fs');
const path = require('node:path');
const { SlashCommandBuilder, AttachmentBuilder, MessageFlags } = require('discord.js');
const config = require('../../config/config');
const { COLORS } = require('../../config/messages');
const { makeEmbed } = require('../../utils/embeds');
const { isAdmin } = require('../../utils/permissions');

// Ganti gambar di bawah /help: timpa file ini (PNG, saran 1200x400 px). Kalau filenya tidak ada, /help tetap jalan tanpa gambar.
const BANNER_PATH = path.join(__dirname, '..', '..', '..', 'assets', 'help-banner.png');
const BANNER_NAME = 'help-banner.png';

// Kategori = nama folder di src/commands. Folder baru otomatis muncul; tambahkan di sini kalau mau label dan urutannya rapi.
const CATEGORY_LABELS = {
  umum: '📌 Umum',
  fun: '🎮 Fun',
  video: '🎬 Video',
  pengumuman: '📢 Pengumuman dan Polling',
  status: '🟢 Status',
  moderasi: '🛡️ Moderasi',
  verifikasi: '✅ Verifikasi',
  mahasiswa: '🎓 Data Mahasiswa',
  role: '🔗 Role Mapping',
  pengaturan: '⚙️ Pengaturan',
  komting: '🗳️ Komting',
};
const ORDER = Object.keys(CATEGORY_LABELS);

const categoryLabel = (cat) =>
  CATEGORY_LABELS[cat] ?? `📁 ${cat.split(/[-_]/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}`;

const categoryRank = (cat) => (ORDER.includes(cat) ? ORDER.indexOf(cat) : ORDER.length);

/** Susun embed /help dari command yang terdaftar. Command admin hanya tampil untuk admin. */
function buildHelpEmbed(commands, { admin, himpunanUrl, hasBanner }) {
  const groups = new Map();
  for (const c of commands) {
    if (c.adminOnly && !admin) continue;
    const cat = c.category || 'lainnya';
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat).push(c);
  }

  const embed = makeEmbed({
    color: COLORS.primary,
    title: '📖 Daftar command',
    description: `Ini command yang bisa kamu pakai${admin ? ', termasuk command khusus admin' : ''}\n🌐 [Kunjungi website himpunan](${himpunanUrl})`,
  });

  // Sisakan ruang di bawah batas total 6000 karakter untuk judul, deskripsi, footer, dan catatan terpotong
  let budget = 6000 - 400;
  let fieldCount = 0;
  let cut = false;
  const cats = [...groups.keys()].sort((a, b) => categoryRank(a) - categoryRank(b) || a.localeCompare(b));

  outer: for (const cat of cats) {
    const lines = groups
      .get(cat)
      .sort((a, b) => a.data.name.localeCompare(b.data.name))
      .map((c) => `\`/${c.data.name}\` ${c.data.description}`.slice(0, 1024));

    let chunk = [];
    const flush = (name) => {
      const value = chunk.join('\n');
      if (fieldCount >= 24 || name.length + value.length > budget) return false;
      embed.addFields({ name, value });
      budget -= name.length + value.length;
      fieldCount += 1;
      chunk = [];
      return true;
    };
    let part = 0;
    for (const line of lines) {
      if ([...chunk, line].join('\n').length > 1024) {
        if (!flush(part++ ? `${categoryLabel(cat)} (lanjutan)` : categoryLabel(cat))) {
          cut = true;
          break outer;
        }
      }
      chunk.push(line);
    }
    if (chunk.length && !flush(part ? `${categoryLabel(cat)} (lanjutan)` : categoryLabel(cat))) {
      cut = true;
      break;
    }
  }

  if (cut) embed.addFields({ name: '…', value: 'Daftarnya kepanjangan, sebagian command tidak ditampilkan' });
  if (hasBanner) embed.setImage(`attachment://${BANNER_NAME}`);
  return embed;
}

module.exports = {
  helpers: { buildHelpEmbed },
  data: new SlashCommandBuilder().setName('help').setDescription('Lihat semua command bot yang bisa kamu pakai'),

  execute(interaction) {
    const hasBanner = fs.existsSync(BANNER_PATH);
    const embed = buildHelpEmbed([...interaction.client.commands.values()], {
      admin: isAdmin(interaction.member),
      himpunanUrl: config.himpunanUrl,
      hasBanner,
    });
    return interaction.reply({
      embeds: [embed],
      files: hasBanner ? [new AttachmentBuilder(BANNER_PATH, { name: BANNER_NAME })] : [],
      flags: MessageFlags.Ephemeral,
    });
  },
};
