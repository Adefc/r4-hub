// cek pemahaman kalimat Tanya data: node tools/test_tanya.js
const { parse, suggest } = require('../tanya.js');
const names = { X136: 'IBOX UDAYANA', X009: 'IBOX TEUKU UMAR', X113: 'IBOX KUTA SQUARE', X008: 'IBOX LIPPO MALL KUTA' };
const nw = Object.fromEntries(Object.entries(names).map(([c, n]) => [c, n.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 5)]));
let bad = 0, n = 0;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function t(q, want, ctx) {
  n++; const p = parse(q, ctx || {}, nw);
  const miss = Object.entries(want).filter(([k, v]) => !eq(p[k], v));
  if (miss.length) { bad++; console.log('GAGAL', JSON.stringify(q), miss.map(([k, v]) => `${k}=${JSON.stringify(p[k])} (harusnya ${JSON.stringify(v)})`).join(', ')); }
  return p;
}
// topik, slang, salah ketik
t('AR bolttech hari ini', { topics: ['bolttech'], rel: 'last' });
t('boltek gmn', { topics: ['bolttech'] });
t('boltteck kemarin brp', { topics: ['bolttech'], rel: 'last' });
t('bolttechnya udah berapa', { topics: ['bolttech'] });
t('tecpro', { topics: ['bolttech'] });
t('operatr', { topics: ['operator'] });
t('indosat MTD', { topics: ['operator'], rel: 'mtd' });
t('aksesoris', { topics: ['acc'] });
t('aksesorris', { topics: ['acc'] });
t('SOB acc berapa', { topics: ['acc'] });
t('financing', { topics: ['financing'] });
t('finacing', { topics: ['financing'] });
t('CNP bulan ini', { topics: ['cnp'], rel: 'mtd' });
t('click and pickup', { topics: ['cnp'] });
t('toko trade-in nol', { topics: ['tradein'] });
t('tukar tambah', { topics: ['tradein'] });
t('omset kemaren', { topics: ['sales'], rel: 'last' });
t('rank racing apple', { topics: ['racing'] });
t('rating google', { topics: ['google'] });
t('google review', { topics: ['google'] });
t('quiz', { topics: ['learning'] });
t('financing dan cnp', { topics: ['financing', 'cnp'] });
// store
t('acc udayana', { topics: ['acc'], store: 'X136' });
t('bolttech TU kemarin', { topics: ['bolttech'], store: 'X009' });
t('operator kuta square', { topics: ['operator'], store: 'X113' });
t('operator kuta', { store: 'X008' });
t('AR acc gs', { store: 'X103' });
t('tsm financing', { topics: ['financing'], store: 'X061' });
t('kata acc', { store: null });
t('acc teuku umar', { store: 'X009' });
// tanggal, bulan, peringkat
t('trade-in tanggal 20', { topics: ['tradein'], day: 20 });
t('bolttech tgl 5', { day: 5 });
t('operator 20 des', { day: 20, month: 12 });
t('acc 15/12', { day: 15, month: 12 });
t('acc november', { month: 11 });
t('acc juli', { month: 7 });
t('operator terendah', { topics: ['operator'], low: true });
t('acc paling bagus', { topics: ['acc'], high: true });
t('CNP vs bulan lalu', { topics: ['cnp'], cmp: true, rel: 'lastmonth' });
t('bolttech dibanding bulan lalu', { cmp: true });
// lanjutan
const c1 = { topics: ['acc'], store: 'X136' };
t('kalau TU?', { topics: ['acc'], store: 'X009', followup: true }, c1);
t('yang terendah?', { topics: ['acc'], low: true, store: null }, c1);
t('operatornya?', { topics: ['operator'], store: 'X136' }, c1);
t('tanggal 20?', { topics: ['acc'], day: 20 }, c1);
t('kemarin?', { topics: ['acc'], rel: 'last' }, c1);
t('operator semua store', { store: null }, c1);
t('trade-in tanggal 20', { topics: ['tradein'], store: null }, c1);
t('kalau operator kemarin?', { topics: ['operator'], store: 'X136' }, c1);
t('store terendah semua menu', { topics: [], low: true }, c1);
// bukan menu
t('pencapaian hari ini', { topics: [], soft: 'ringkasan' });
t('ringkasan semua menu', { soft: 'ringkasan' });
t('data s/d tanggal berapa', { topics: [], soft: 'tanggal' });
t('kamu bisa apa', { soft: 'help' });
t('cuaca besok', { topics: [], soft: null });
n++; if (!eq(suggest('boltx'), ['bolttech']) && !suggest('boltx').includes('bolttech')) { bad++; console.log('GAGAL saran boltx', suggest('boltx')); }
console.log(bad ? `${bad} dari ${n} gagal` : `OK ${n} kasus`); process.exit(bad ? 1 : 0);
