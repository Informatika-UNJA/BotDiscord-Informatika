const { ActionRowBuilder } = require('discord.js');

/** Salin baris komponen pesan dengan semua tombol/menu dinonaktifkan (dipakai saat game selesai atau timeout). */
function disableComponents(rows = []) {
  return rows.map((row) => {
    const builder = ActionRowBuilder.from(row);
    for (const component of builder.components) component.setDisabled?.(true);
    return builder;
  });
}

module.exports = { disableComponents };
