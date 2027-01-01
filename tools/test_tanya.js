// cek pencocok kata kunci Tanya data: node tools/test_tanya.js
const { match } = require('../tanya.js');
const cases = {
  'AR bolttech hari ini': 'bolttech', 'boltek gimana': 'bolttech', 'Bolttech': 'bolttech', 'tecpro kemarin': 'bolttech',
  'AR operator': 'operator', 'indosat MTD': 'operator', 'acc kemarin': 'acc', 'SOB acc berapa': 'acc', 'aksesoris': 'acc',
  'financing': 'financing', 'CNP bulan ini': 'financing', 'toko trade-in nol': 'tradein', 'tukar tambah': 'tradein',
  'rank racing apple': 'racing', 'google review': 'google', 'toko paling rendah': 'rendah', 'data s/d tanggal berapa': 'tanggal',
  'pencapaian hari ini': 'ringkasan', 'ringkasan semua menu': 'ringkasan', 'quiz': 'learning', 'cuaca besok': null,
};
let bad = 0;
for (const [q, want] of Object.entries(cases)) { const got = match(q); if (got !== want) { bad++; console.log('GAGAL', JSON.stringify(q), 'dapat', got, 'harusnya', want); } }
console.log(bad ? `${bad} gagal` : `OK ${Object.keys(cases).length} kasus`); process.exit(bad ? 1 : 0);
