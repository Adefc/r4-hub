// AR Bolttech & AR Operator untuk tanggal yang dipilih di kalender, coverage TSH Ade Fajri (11 store).
// Baca file data yang sama dengan yang di-push run harian, jadi ikut terbarui tanpa langkah tambahan.
(function () {
  const box = document.getElementById('arDay');
  if (!box) return;
  const TSH = 'Ade';
  const PROV = [['Telkomsel', 'tsel'], ['Indosat', 'isat'], ['XL', 'xl']];
  const get = (u, csv) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? (csv ? r.text() : r.json()) : null)).catch(() => null);
  function parseCSV(t) {  // RFC 4180: kutip ganda, koma & baris baru di dalam kutip
    if (!t) return [];
    const out = []; let row = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(f); out.push(row); row = []; f = ''; }
      else f += ch;
    }
    if (f || row.length) { row.push(f); out.push(row); }
    const h = out.shift() || [];
    return out.filter((r) => r.length > 1).map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]])));
  }

  const rows = (j) => (Array.isArray(j) ? j : j && j.rows) || [];
  const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1).replace('.', ',') + '%' : '–');
  const num = (n) => Math.round(n).toLocaleString('id-ID');
  // ≥ 1000 jt pakai M (miliar), 1 M = 1000 jt (Adee 27 Des)
  const rp = (n) => 'Rp ' + (n >= 1e9 ? (n / 1e9).toFixed(2).replace('.', ',') + ' M' : n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' jt' : num(n));
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // file yang gagal dimuat ulang (mis. jaringan putus sesaat saat Capture) memakai hasil terakhir yang berhasil,
  // supaya kolom seperti AR Operator tidak mendadak kosong (Adee 26 Des: "Operator 0 undefined", NaN/NaN)
  const lastGood = {};
  const getKeep = (u, csv) => get(u, csv).then((v) => {
    if (v != null && (typeof v !== 'string' || v.length)) lastGood[u] = v;
    return lastGood[u] != null ? lastGood[u] : v;
  });
  const load = () => Promise.all([
    getKeep('bolttech/data/stores.json'), getKeep('bolttech/data/info.json'),
    getKeep('operator/data/storedaily.json'), getKeep('operator/data/stores.json'), getKeep('acc/data/acc.json'),
    getKeep('financing/data/ti.csv', 1), getKeep('financing/data/trx.csv', 1),
  ]).then(([bs, bi, od, os, ac, fti, ftrx]) => {
    const bStores = rows(bs).filter((s) => s.tsh === TSH && s.dd);
    const bInfo = rows(bi)[0] || {};
    // Bolttech: dd = "device/tecpro" per hari, dv = nilai TecPro per hari (indeks 0 = tgl 1)
    const bolt = {}, boltS = {};
    const month = (bInfo.cutoff || '').slice(0, 7);
    bStores.forEach((s) => {
      const dd = s.dd.split(';'), dv = (s.dv || '').split(';');
      dd.forEach((x, i) => {
        const [dev, tec] = x.split('/').map(Number);
        const k = `${month}-${String(i + 1).padStart(2, '0')}`;
        const o = (bolt[k] = bolt[k] || { dev: 0, tec: 0, val: 0, n: 0 });
        o.dev += dev || 0; o.tec += tec || 0; o.val += Number(dv[i]) || 0; o.n++;
        (boltS[k] = boltS[k] || {})[s.code] = { dev: dev || 0, tec: tec || 0 };
      });
    });
    const mine = rows(os).filter((s) => s.tsh === TSH && (!s.operator || s.operator === 'SEMUA'));
    const codes = new Set(mine.map((s) => s.code));
    const names = {};
    mine.forEach((s) => { names[s.code] = (s.store || s.code).replace(/^IBOX\s+/i, ''); });
    const op = {}, opS = {};
    rows(od).forEach((r) => {
      if (!codes.has(r.code)) return;
      const o = (op[r.date] = op[r.date] || { dev: 0, qty: 0, rev: 0 });
      o.dev += r.dev || 0; o.qty += r.qty_all || 0; o.rev += r.rev_all || 0;
      (opS[r.date] = opS[r.date] || {})[r.code] = { dev: r.dev || 0, qty: r.qty_all || 0 };
      PROV.forEach(([, k]) => { o['r_' + k] = (o['r_' + k] || 0) + (r['rev_' + k] || 0); o['q_' + k] = (o['q_' + k] || 0) + (r['qty_' + k] || 0); });
    });
    // Aksesori (tools/build_acc.py): baris per tanggal & store, sudah khusus 11 store Ade
    const acc = {}, accS = {};
    rows(ac).forEach((r) => {
      (accS[r.date] = accS[r.date] || {})[r.code] = r;
      const o = (acc[r.date] = acc[r.date] || { acc_q: 0, acc_v: 0, dev: 0, omset: 0 });
      o.acc_q += r.acc_q; o.acc_v += r.acc_v; o.dev += r.dev; o.omset += r.omset;
      o.t12 = (o.t12 || 0) + (r.t12 || 0); o.t24 = (o.t24 || 0) + (r.t24 || 0); o.t36 = (o.t36 || 0) + (r.t36 || 0);
    });
    // Trade-in (unit) & CNP (click & pickup: a_onl / sales) per tanggal, dari data Financing
    const fin = {}, finS = {};
    const fadd = (r, k, v) => { const o = (fin[r.date] = fin[r.date] || { ti: 0, cnp: 0, sales: 0, fn: 0 }); o[k] += v;
      const so = ((finS[r.date] = finS[r.date] || {})[r.site] = finS[r.date][r.site] || { ti: 0, cnp: 0, sales: 0, fn: 0 }); so[k] += v; };
    parseCSV(fti).forEach((r) => { if (codes.has(r.site)) fadd(r, 'ti', +r.ti_q || 0); });
    parseCSV(ftrx).forEach((r) => { if (codes.has(r.site)) { fadd(r, 'cnp', +r.a_onl || 0); fadd(r, 'sales', +r.sales || 0);
      // financing % = HCI+Indodana+Kredivo+Akulaku+SPayLater+lainnya ÷ sales (sama dashboard Financing)
      fadd(r, 'fn', ['hci', 'ind', 'kdv', 'akl', 'spl', 'fo'].reduce((t, k) => t + (+r['a_' + k] || 0), 0)); } });
    return { bolt, op, acc, fin, boltS, opS, accS, finS, names, stores: bStores.length };
  });
  // peta 3 teritori (sama dengan latar login, tapi tajam) untuk ruang kosong di Capture HD
  const mapImg = new Promise((done) => {
    if (!window.R4MAP) { done(null); return; }
    // warna sama dengan latar login, tanpa blur; ditulis langsung di atribut (gaya <style> tidak terbaca saat jadi gambar)
    const paint = { c: 'fill="#ffffff" fill-opacity=".075" stroke="#ffffff" stroke-opacity=".12" stroke-width="1"',
      k: 'fill="#f97316" fill-opacity=".2" stroke="#fb923c" stroke-opacity=".65" stroke-width="1.6" stroke-linejoin="round"',
      j: 'fill="#3b82f6" fill-opacity=".22" stroke="#60a5fa" stroke-opacity=".7" stroke-width="1.6" stroke-linejoin="round"',
      b: 'fill="#a855f7" fill-opacity=".3" stroke="#c084fc" stroke-opacity=".8" stroke-width="1.6" stroke-linejoin="round"',
      d: 'fill="#ffffff" fill-opacity=".85"' };
    const svg = window.R4MAP.replace(/ class="mp"/, ' width="780" height="732"')  // ukuran tetap: potongan sumber pakai koordinat SVG
      .replace(/class="([ckjbd])"/g, (m, k) => paint[k]);
    const im = new Image();
    im.onload = () => done(im); im.onerror = () => done(null);
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
  let data = load();
  window.r4DayData = () => data;  // dipakai asisten Tanya data (tanya.js)  // dimuat ulang saat Capture, supaya aplikasi yang lama terbuka tetap pakai file terbaru

  // jumlah s/d tanggal itu (bulan yang sama)
  const mtd = (map, key, f) => Object.keys(map).filter((k) => k.slice(0, 7) === key.slice(0, 7) && k <= key)
    .reduce((a, k) => { f.forEach((x) => { a[x] = (a[x] || 0) + map[k][x]; }); return a; }, {});

  const MON = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const last = (map) => { const k = Object.keys(map).sort().pop(); return k ? `, data terakhir ${+k.slice(8)} ${MON[+k.slice(5, 7) - 1]}` : ''; };
  const provs = (day, m) => `<div class="ar-prov">${PROV.map(([n, k]) => `<div class="ar-prov__r"><span>${n}</span><b>${rp(day['r_' + k])}</b><span>${num(day['q_' + k])} pkt</span><span class="ar-prov__m">MTD ${rp(m['r_' + k])}</span></div>`).join('')}</div>`;
  // Garis standar (skin Beranda 1 Jan): isi = nilai hari itu, garis tegak = standar (di tengah, skala 0–2x standar).
  const stdBar = (a, b, std) => {
    if (!b) return '';
    const v = a / b, w = Math.max(0, Math.min(v / (2 * std), 1)) * 100, ok = v >= std;
    return `<div class="ar-std ${ok ? 'ar-std--ok' : 'ar-std--low'}" role="img" aria-label="${ok ? 'Di atas' : 'Di bawah'} standar ${Math.round(std * 100)}%"><i style="width:${w.toFixed(1)}%"></i><b></b></div>
      <div class="ar-std__t">${ok ? 'Di atas' : 'Di bawah'} standar ${Math.round(std * 100)}%</div>`;
  };
  const tile = (name, day, m, a, b, unit, val, map, extra, std) => {
    if (!day) return `<div class="ar-tile"><div class="ar-tile__k">${name}</div><div class="ar-day__empty">Belum ada data${last(map)}</div></div>`;
    const arD = day[b] ? day[a] / day[b] : 0, arM = m[b] ? m[a] / m[b] : 0;
    const cls = !day[b] ? '' : arD >= arM ? 'ar-up' : 'ar-dn';
    return `<div class="ar-tile"><div class="ar-tile__k">${name}</div>
      <div class="ar-tile__v ${cls}">${pct(day[a], day[b])}</div>${std ? stdBar(day[a], day[b], std) : ''}
      <div class="ar-tile__s">${num(day[a])} ${unit} / ${num(day[b])} device · ${rp(day[val])}</div>
      <div class="ar-tile__m">MTD ${pct(m[a], m[b])} <span class="ar-tile__s">(${num(m[a])}/${num(m[b])})</span></div>${extra ? extra(day, m) : ''}</div>`;
  };

  // AR & SOB aksesori; MTD dihitung dari hari pertama yang ada datanya 
  const accTile = (day, m, map, key, note) => {
    if (!day) return `<div class="ar-tile"><div class="ar-tile__k">AR &amp; SOB% Acc</div><div class="ar-day__empty">Belum ada data${last(map)}</div></div>`;
    const first = Object.keys(map).filter((k) => k.slice(0, 7) === key.slice(0, 7)).sort()[0];
    const from = first && +first.slice(8) > 1 ? ` <span class="ar-tile__s">· dari ${+first.slice(8)} ${MON[+first.slice(5, 7) - 1]}</span>` : '';
    const cls = (a, b, ma, mb) => (!b ? '' : a / b >= (mb ? ma / mb : 0) ? 'ar-up' : 'ar-dn');
    // AR Acc & SOB% Acc berdampingan dalam satu baris (Adee 26 Des); keterangan tanggal sekali saja
    return `<div class="ar-acc-pair">${note ? `<div class="ar-acc-pair__note">${note.replace(/^ · /, '')}</div>` : ''}<div class="ar-tile"><div class="ar-tile__k">AR Acc</div>
      <div class="ar-tile__v ${cls(day.acc_q, day.dev, m.acc_q, m.dev)}">${pct(day.acc_q, day.dev)}</div>${stdBar(day.acc_q, day.dev, 1.8)}
      <div class="ar-tile__s">${num(day.acc_q)} acc / ${num(day.dev)} device</div>
      <div class="ar-tile__m">MTD ${pct(m.acc_q, m.dev)} <span class="ar-tile__s">(${num(m.acc_q)}/${num(m.dev)})</span>${from}</div></div>
      <div class="ar-tile"><div class="ar-tile__k">SOB% Acc</div>
      <div class="ar-tile__v ${cls(day.acc_v, day.omset, m.acc_v, m.omset)}">${pct(day.acc_v, day.omset)}</div>${stdBar(day.acc_v, day.omset, 0.08)}
      <div class="ar-tile__s">${rp(day.acc_v)} / ${rp(day.omset)} omset</div>
      <div class="ar-tile__m">MTD ${pct(m.acc_v, m.omset)} <span class="ar-tile__s">(${rp(m.acc_v)})</span>${from}</div></div></div>`;
  };

  // Capture HD: tabel per store untuk tanggal yang tampil di kartu
  function capture(D, ka, ko, kb, kf, MAPI, mt) {
    const lab = (x) => (x ? `${+x.slice(8)} ${MON[+x.slice(5, 7) - 1]}` : 'belum ada data');
    const codes = Object.keys(D.names).sort((a, b) => D.names[a].localeCompare(D.names[b]));
    // mt = versi MTD (Adee 27 Des): per store dijumlah dari tgl 1 s/d tanggal data, bulan yang sama
    const sumS = (map, key) => { const o = {}; Object.keys(map).filter((k) => k.slice(0, 7) === key.slice(0, 7) && k <= key).forEach((k) =>
      Object.entries(map[k]).forEach(([cd, v]) => { const t = (o[cd] = o[cd] || {}); Object.keys(v).forEach((f) => { if (typeof v[f] === 'number') t[f] = (t[f] || 0) + v[f]; }); })); return o; };
    const allF = (map, key) => [...new Set([].concat(...Object.values(map).map((v) => Object.keys(v).filter((f) => typeof v[f] === 'number'))))];
    const pick = (map, key) => (mt ? (map[key] ? mtd(map, key, allF(map, key)) : undefined) : map[key]);
    const A = (mt ? sumS(D.accS, ka) : D.accS[ka]) || {}, O = (mt ? sumS(D.opS, ko) : D.opS[ko]) || {}, B = (mt ? sumS(D.boltS, kb) : D.boltS[kb]) || {}, F = (mt ? sumS(D.finS, kf) : D.finS[kf]) || {};
    // hari aktif bulan ini s/d tanggal data (untuk target sales L3M versi MTD)
    const nDay = mt ? Object.keys(D.fin).filter((x) => x.slice(0, 7) === kf.slice(0, 7) && x <= kf && D.fin[x].sales > 0).length || 1 : 1;
    const lab2 = (x) => (mt && x ? `1–${lab(x)}` : lab(x));
    const p1 = (a, b) => (b ? ((a / b) * 100).toFixed(1).replace('.', ',') + '%' : '–');
    // standar Adee (26 Des): hijau = di atas/sama standar, merah = di bawah; trade-in 0 unit = merah
    const STD = { acc: 1.8, sob: 0.08, op: 0.30, bt: 0.35, cnp: 0.03 };
    // standar Financing (Adee 26 Des): rata-rata % harian area 3 bulan terakhir (1 tgl dua bulan lalu s/d tanggal aktif)
    const fy = +kf.slice(0, 4), fmo = +kf.slice(5, 7) - 3;
    const fFrom = `${fmo < 0 ? fy - 1 : fy}-${String(((fmo + 12) % 12) + 1).padStart(2, '0')}-01`;
    const fDays = Object.keys(D.fin).filter((x) => x >= fFrom && x <= kf && D.fin[x].sales > 0).sort();
    STD.fin = fDays.length ? fDays.reduce((t, x) => t + D.fin[x].fn / D.fin[x].sales, 0) / fDays.length : null;
    // standar per store (koreksi Adee): rata-rata % harian store itu sendiri di rentang yang sama
    const finStdS = {};
    Object.keys(D.finS).forEach((x) => { if (x < fFrom || x > kf) return; Object.entries(D.finS[x]).forEach(([cd, o]) => {
      if (!(o.sales > 0)) return; const a = (finStdS[cd] = finStdS[cd] || [0, 0, 0]); a[0] += o.fn / o.sales; a[1]++; a[2] += o.sales; }); });
    // L3M sales (Adee): rata-rata sales harian ex-VAT tiap store di rentang yang sama; Total = rata-rata harian area
    const l3m = (r) => (r.tot ? (fDays.length ? fDays.reduce((t, x) => t + D.fin[x].sales, 0) / fDays.length : null) : finStdS[r.c] ? finStdS[r.c][2] / finStdS[r.c][1] : null);
    const fStd = (r) => (r.tot ? STD.fin : finStdS[r.c] ? finStdS[r.c][0] / finStdS[r.c][1] : null);
    const fSt = (r) => { const sd = fStd(r); return r.f && r.f.sales && sd != null ? (r.f.fn / r.f.sales >= sd ? 1 : -1) : 0; };
    const pc1 = (v) => (v == null ? '–' : (v * 100).toFixed(1).replace('.', ',') + '%');
    const finStd = STD.fin == null ? '' : `${(STD.fin * 100).toFixed(1).replace('.', ',')}%`;
    const st = (a, b, k) => (b && STD[k] != null ? (a / b >= STD[k] ? 1 : -1) : 0);
    const GOOD = '#8fcfa4', BAD = '#e8a0a0', GOOD_BG = 'rgba(110,180,135,0.13)', BAD_BG = 'rgba(210,120,120,0.15)';
    const cols = [
      // sales overall hari itu, ex-VAT (sales di data Financing = SLS ex-tax per site)
      ['Sales', (r) => { const L = l3m(r) == null ? null : l3m(r) * nDay; return [r.f && rp(r.f.sales), r.f && L != null ? `L3M${mt ? ` ${nDay} hr` : ''} ${rp(L)}` : '', r.f && L != null ? (r.f.sales >= L ? 1 : -1) : 0]; }, kf],
      ['AR Acc', (r) => [r.a && p1(r.a.acc_q, r.a.dev), r.a && `${num(r.a.acc_q)}/${num(r.a.dev)}`, r.a && st(r.a.acc_q, r.a.dev, 'acc')], ka],
      ['SOB% Acc', (r) => [r.a && p1(r.a.acc_v, r.a.omset), r.a && rp(r.a.acc_v), r.a && st(r.a.acc_v, r.a.omset, 'sob')], ka],
      ['AR Bolttech', (r) => [r.b && p1(r.b.tec, r.b.dev), r.b && `${num(r.b.tec)}/${num(r.b.dev)}`, r.b && st(r.b.tec, r.b.dev, 'bt')], kb],
      ['AR Operator', (r) => [r.o && p1(r.o.qty, r.o.dev), r.o && `${num(r.o.qty)}/${num(r.o.dev)}`, r.o && st(r.o.qty, r.o.dev, 'op')], ko],
      ['Trade-in', (r) => [r.f && `${num(r.f.ti)} unit`, r.f && !r.f.ti && !r.tot ? lastTi(r.c) : '', r.f && (r.f.ti ? 0 : -1)], kf],
      ['SOB CNP', (r) => [r.f && p1(r.f.cnp, r.f.sales), r.f && rp(r.f.cnp), r.f && st(r.f.cnp, r.f.sales, 'cnp')], kf],
      ['Financing', (r) => [r.f && p1(r.f.fn, r.f.sales), r.f && `avg ${pc1(fStd(r))}`, r.f && fSt(r)], kf],
    ];
    // trade-in 0 hari itu: tanggal terakhir ada trade-in + jumlah hari, dihitung inklusif (14 s/d 20 = 7 hari, aturan Adee)
    const lastTi = (code) => {
      const d = Object.keys(D.finS).filter((x) => x < kf && D.finS[x][code] && D.finS[x][code].ti > 0).sort().pop();
      return d ? `(${lab(d)}, ${Math.round((Date.parse(kf) - Date.parse(d)) / 864e5) + 1} hr)` : '(belum ada)';
    };
    const sum = (m, f) => Object.values(m).reduce((t, x) => { f.forEach((k) => { t[k] += x[k] || 0; }); return t; }, Object.fromEntries(f.map((k) => [k, 0])));
    // urutan store: paling banyak capai standar di atas; seri = rata-rata (nilai ÷ standar)
    const RAT = [(r) => r.a && r.a.dev && r.a.acc_q / r.a.dev / STD.acc, (r) => r.a && r.a.omset && r.a.acc_v / r.a.omset / STD.sob,
      (r) => r.o && r.o.dev && r.o.qty / r.o.dev / STD.op, (r) => r.b && r.b.dev && r.b.tec / r.b.dev / STD.bt,
      (r) => r.f && r.f.sales && r.f.cnp / r.f.sales / STD.cnp, (r) => r.f && r.f.sales && fStd(r) && r.f.fn / r.f.sales / fStd(r)];
    const rank = (r) => {
      const met = cols.filter(([h, f]) => h !== 'Sales' && (h === 'Trade-in' ? r.f && r.f.ti > 0 : f(r)[2] === 1)).length;
      const rs = RAT.map((g) => g(r)).filter((x) => typeof x === 'number');
      return met * 100 + (rs.length ? rs.reduce((t, x) => t + Math.min(x, 3), 0) / rs.length : 0);
    };
    const list = codes.map((c) => ({ c, n: D.names[c], a: A[c], o: O[c], b: B[c], f: F[c] }))
      .map((r) => ({ ...r, rk: rank(r) })).sort((x, y) => y.rk - x.rk)
      .concat([{ n: 'Total Ade Fajri', tot: 1, a: pick(D.acc, ka), o: sum(O, ['qty', 'dev']), b: sum(B, ['tec', 'dev']), f: pick(D.fin, kf) }]);
    const font = getComputedStyle(document.body).fontFamily;
    // kolom nama selebar nama terpanjang, semua baris satu ukuran & gaya (tanpa dipadatkan)
    const mc = document.createElement('canvas').getContext('2d');
    mc.font = `800 12px ${font}`;
    const NW = Math.max(150, ...list.map((r) => mc.measureText(r.n).width)) + 42;  // + nomor peringkat
    // kiri: kartu analisis area (harian + MTD), kanan: tabel per store
    const pctN = (x, y) => (y ? x / y : null);
    const bd = pick(D.bolt, kb), bm = bd && mtd(D.bolt, kb, ['tec', 'dev']);
    const ax = pick(D.acc, kb), axm = ax && mtd(D.acc, kb, ['t12', 't24', 't36']);
    const od = pick(D.op, ko), om = od && mtd(D.op, ko, ['qty', 'dev'].concat(...PROV.map(([, x]) => ['r_' + x, 'q_' + x])));
    const ad = pick(D.acc, ka), am = ad && mtd(D.acc, ka, ['acc_q', 'acc_v', 'dev', 'omset']);
    const tiles = [];
    const sd0 = pick(D.fin, kf), sm0 = sd0 && mtd(D.fin, kf, ['sales']);
    if (sd0) tiles.push({ k: `Sales overall${kf === ka ? '' : ' · ' + lab2(kf)}`, txt: rp(sd0.sales), up: null, s: 'tanpa PPN, 11 store', m: rp(sm0.sales), x: [] });
    if (bd) tiles.push({ k: `AR Bolttech${kb === ka ? '' : ' · ' + lab2(kb)}`, v: pctN(bd.tec, bd.dev), mv: pctN(bm.tec, bm.dev), std: STD.bt, s: `${num(bd.tec)} TecPro / ${num(bd.dev)} device · standar 35%`, m: `(${num(bm.tec)}/${num(bm.dev)})`,
      x: ax && (ax.t12 + ax.t24 + ax.t36) ? [`Mix 24 bln ${p1(ax.t24, ax.t12 + ax.t24 + ax.t36)} (${num(ax.t24)}/${num(ax.t12 + ax.t24 + ax.t36)}) ${mt ? '' : `· MTD ${p1(axm.t24, axm.t12 + axm.t24 + axm.t36)}`}`] : [] });
    if (od) tiles.push({ k: `AR Operator${ko === ka ? '' : ' · ' + lab2(ko)}`, v: pctN(od.qty, od.dev), mv: pctN(om.qty, om.dev), std: STD.op, s: `${num(od.qty)} paket / ${num(od.dev)} device · standar 30%`, m: `(${num(om.qty)}/${num(om.dev)})`,
      x: PROV.map(([n, k]) => `${n}  ${rp(od['r_' + k])} · ${num(od['q_' + k])} pkt${mt ? '' : ` · MTD ${rp(om['r_' + k])}`}`) });
    if (ad) {
      const accFrom = Object.keys(D.acc).filter((k) => k.slice(0, 7) === ka.slice(0, 7)).sort()[0];
      const af = mt && accFrom && accFrom < ka && +accFrom.slice(8) > 1 ? ` · dari ${lab(accFrom)}` : '';
      tiles.push({ k: 'AR Acc' + af, v: pctN(ad.acc_q, ad.dev), mv: pctN(am.acc_q, am.dev), std: STD.acc, s: `${num(ad.acc_q)} acc / ${num(ad.dev)} device · standar 180%`, m: `(${num(am.acc_q)}/${num(am.dev)})`, x: [] });
      tiles.push({ k: 'SOB% Acc' + af, v: pctN(ad.acc_v, ad.omset), mv: pctN(am.acc_v, am.omset), std: STD.sob, s: `${rp(ad.acc_v)} / ${rp(ad.omset)} omset · standar 8%`, m: `(${rp(am.acc_v)})`, x: [] });
    }
    const fd = pick(D.fin, kf), fm = fd && mtd(D.fin, kf, ['ti', 'cnp', 'sales', 'fn']);
    if (fd) {
      tiles.push({ k: `Trade-in${kf === ka ? '' : ' · ' + lab2(kf)}`, txt: `${num(fd.ti)} unit`, up: fd.ti > 0 ? null : false, s: mt ? 'unit trade-in bulan ini' : 'unit trade-in hari itu', m: `${num(fm.ti)} unit`, x: [] });
      tiles.push({ k: `SOB CNP${kf === ka ? '' : ' · ' + lab2(kf)}`, v: pctN(fd.cnp, fd.sales), mv: pctN(fm.cnp, fm.sales), std: STD.cnp, s: `${rp(fd.cnp)} / ${rp(fd.sales)} sales · standar 3%`, m: `(${rp(fm.cnp)})`, x: [], side: 1 });
      tiles.push({ k: `Financing${kf === ka ? '' : ' · ' + lab2(kf)}`, v: pctN(fd.fn, fd.sales), mv: pctN(fm.fn, fm.sales), std: STD.fin, s: `${rp(fd.fn)} / ${rp(fd.sales)} sales${finStd ? ' · avg area ' + finStd : ''}`, m: `(${rp(fm.fn)})`, x: [], side: 1 });
    }
    // catatan otomatis di bawah tabel: toko tanpa jualan, di bawah standar, terbaik
    const has = (m) => Object.keys(m).length > 0;
    // shortcut: nama pendek 11 store Ade di-hardcode, store baru pakai nama panjang
    const SHORT = { X008: 'Lippo Kuta', X009: 'Teuku Umar', X061: 'TSM', X103: 'Gatsu', X109: 'Living World', X113: 'Kuta Square', X130: 'Seminyak Village', X136: 'Dewata Udayana', X140: 'Discovery', X162: 'Gianyar', X181: 'Imam Bonjol' };
    const stores = list.filter((r) => !r.tot).map((r) => ({ ...r, n: SHORT[r.c] || r.n }));
    const notes = [], zero = [];
    stores.forEach((r) => {
      const dev = (r.a && r.a.dev) || (r.o && r.o.dev) || (r.b && r.b.dev) || 0, z = [];
      if (!dev && (has(A) || has(O))) { zero.push(`${r.n} (tidak ada penjualan device)`); return; }
      if (has(O) && !(r.o && r.o.qty)) z.push('operator');
      if (has(B) && !(r.b && r.b.tec)) z.push('Bolttech');
      if (has(F) && !(r.f && r.f.ti)) z.push('trade-in');
      if (has(A) && !(r.a && r.a.acc_q)) z.push('acc');
      if (z.length) zero.push(`${r.n} (${z.join(', ')})`);
    });
    if (zero.length) notes.push('Tidak jualan: ' + zero.join(' · '));
    const below = [];
    cols.forEach(([h, f]) => {
      if (h === 'Trade-in') return;
      const n = stores.filter((r) => f(r)[2] === -1).map((r) => r.n);
      if (n.length) below.push(`${h} (${n.length}): ${n.join(', ')}`);
    });
    if (below.length) notes.push('Di bawah standar: ' + below.join(' · '));
    const score = stores.map((r) => {
      const v = cols.filter(([h]) => h !== 'Sales').map(([, f]) => f(r)[2]).filter((x) => x === 1 || x === -1);
      return { n: r.n, ok: v.filter((x) => x === 1).length, of: v.length };
    }).filter((x) => x.of).sort((a, b) => b.ok / b.of - a.ok / a.of || b.ok - a.ok);
    if (score.length && score[0].ok) {
      const best = score.filter((x) => x.ok === score[0].ok && x.of === score[0].of).map((x) => x.n);
      notes.push(`Terbaik: ${best.join(', ')} (${score[0].ok} dari ${score[0].of} indikator capai standar)`);
    }
    const th = (t) => 86 + t.x.length * 18 + (t.x.length ? 8 : 0);
    const S = 3, PAD = 16, GX = 14, LW = 310, CW = 92, RH = 40;
    const TX = PAD + LW + GX, TW = NW + CW * cols.length, W = TX + TW + PAD;
    // SOB CNP & Financing area (side) pindah ke bawah Catatan di kolom kanan (Adee 26 Des), sisanya di kiri
    const TOP = 54;  // judul tinggal satu baris
    const leftT = tiles.filter((t) => !t.side), sideT = tiles.filter((t) => t.side);
    const leftH = leftT.reduce((h, t) => h + th(t) + 10, 0);
    // bungkus catatan per baris sesuai lebar gambar
    // catatan di ruang kosong bawah tabel per store (kolom kanan), huruf kecil
    mc.font = `500 10.5px ${font}`;
    const wrap = (t) => t.split(' ').reduce((ls, w) => { const l = ls[ls.length - 1]; if (l && mc.measureText(l + ' ' + w).width < TW - 28) ls[ls.length - 1] = l + ' ' + w; else ls.push(w); return ls; }, []);
    const nl = notes.map(wrap);
    const NH = nl.length ? 34 + nl.reduce((h, l) => h + l.length * 14 + 5, 0) : 0;
    const GH = 24, NY = TOP + GH + RH * (list.length + 1) + 10;
    const SY = NY + (NH ? NH + 4 : 0), SH = sideT.length ? Math.max(...sideT.map(th)) : 0;
    const FY = (SH ? SY + SH : NY + NH) + 22;  // keterangan Standar di bawah kartu SOB CNP & Financing (Adee 27 Des)
    const BODY = Math.max(TOP + 6 + leftH, FY + 20, MAPI ? TOP + leftH + 262 : 0);  // peta min 262: zoom sama seperti sebelum kartu AR Operator ikut tampil (Adee 26 Des)
    const H = BODY + 12;
    const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
    const c = cv.getContext('2d'); c.scale(S, S);
    const fmt = (v) => (v == null ? '–' : (v * 100).toFixed(1).replace('.', ',') + '%');
    c.fillStyle = '#111827'; c.fillRect(0, 0, W, H);
    // judul satu baris (Adee 26 Des): Data .. · REVIEW HARIAN .. · AR & SOB ..
    const same = ka === ko && ko === kb;
    let hx = PAD;
    const hpart = (txt, color, f) => { c.fillStyle = color; c.font = f; c.fillText(txt, hx, 36); mc.font = f; hx += mc.measureText(txt).width + 12; };
    // tanggal data di ujung kanan atas (Adee 27 Des)
    c.fillStyle = '#f8fafc'; c.font = `700 19px ${font}`; c.textAlign = 'right'; c.fillText(`${mt ? 'MTD' : 'Data'} ${lab2(same ? ka : (ka || ko || kb))}`, W - PAD, 36); c.textAlign = 'left';
    hpart((mt ? 'REVIEW MTD' : 'REVIEW HARIAN') + ' · AR COVERAGE ADE FAJRI · 11 STORE', '#ff8c42', `700 11px ${font}`);
    hpart(same ? 'AR & SOB% Acc · AR Operator · AR Bolttech' : `Acc ${lab2(ka)} · Operator ${lab2(ko)} · Bolttech ${lab2(kb)}`, '#94a3b8', `500 11px ${font}`);
    // kartu area
    const drawTile = (t, X, Y, w, h) => {
      c.beginPath(); c.roundRect ? c.roundRect(X, Y, w, h, 12) : c.rect(X, Y, w, h); c.fillStyle = '#1a2232'; c.fill();
      c.textAlign = 'left';
      c.fillStyle = '#94a3b8'; c.font = `700 12px ${font}`; c.fillText(t.k, X + 14, Y + 22);
      const up = t.txt ? t.up : t.v == null || t.std == null ? null : t.v >= t.std;
      c.fillStyle = up == null ? '#f8fafc' : up ? GOOD : BAD; c.font = `800 24px ${font}`; c.fillText(t.txt || fmt(t.v), X + 14, Y + 50);
      c.fillStyle = '#94a3b8'; c.font = `500 11.5px ${font}`; c.fillText(t.s, X + 14, Y + 67, w - 28);
      if (!mt) { c.fillStyle = '#f8fafc'; c.font = `700 12px ${font}`; const ml = t.txt ? 'MTD ' : `MTD ${fmt(t.mv)} `; c.fillText(ml, X + 14, Y + 82);
      c.fillStyle = '#94a3b8'; c.font = `500 11.5px ${font}`; mc.font = `700 12px ${font}`; c.fillText(t.m, X + 14 + mc.measureText(ml).width + 2, Y + 82); }
      t.x.forEach((line, i) => { c.fillStyle = '#cbd5e1'; c.font = `500 11px ${font}`; c.fillText(line, X + 14, Y + 104 + i * 18, w - 28); });
    };
    let ly = TOP;
    leftT.forEach((t) => { const h = th(t); drawTile(t, PAD, ly, LW, h); ly += h + 10; });
    // ruang kosong di bawah kartu kiri: peta R4 (warna = latar login, tajam); 3 teritori selalu utuh di dalam kotak, sisa kotak diisi peta sekitarnya
    const gapH = BODY - ly;
    if (MAPI && gapH > 80) {
      c.save(); c.beginPath(); c.roundRect ? c.roundRect(PAD, ly, LW, gapH, 12) : c.rect(PAD, ly, LW, gapH); c.fillStyle = '#141b29'; c.fill(); c.clip();
      const BX = 170, BY = 115, BW = 610, BH = 625;  // kotak 3 teritori (Kalimantan, Jatim, Bali Nusra s/d Kupang) di koordinat SVG
      const sc = Math.min((gapH - 12) / BH, (LW - 12) / BW);
      const ox = PAD + LW / 2 - (BX + BW / 2) * sc, oy = ly + gapH / 2 - (BY + BH / 2) * sc;
      c.drawImage(MAPI, ox, oy, 780 * sc, 732 * sc);
      c.restore();
    }
    if (sideT.length) { const sw = (TW - 10 * (sideT.length - 1)) / sideT.length; sideT.forEach((t, i) => drawTile(t, TX + i * (sw + 10), SY, sw, SH)); }
    // tabel per store
    let y = TOP;
    // grup kolom (permintaan Adee): Aksesoris | VAS | Lainnya, dengan garis pemisah
    const GROUPS = [['Sales', 0, 1], ['Aksesoris', 1, 3], ['VAS', 3, 5], ['Lainnya', 5, cols.length]];
    GROUPS.forEach(([g, a, b]) => {
      const gx = TX + NW + CW * a, gw = CW * (b - a);
      c.fillStyle = '#26324a'; c.fillRect(gx + 2, y, gw - 4, GH - 4);
      c.fillStyle = '#ffb27a'; c.font = `800 11px ${font}`; c.textAlign = 'center'; c.fillText(g.toUpperCase(), gx + gw / 2, y + 14);
    });
    // keterangan urutan di atas kolom Store (Adee 30 Des)
    c.fillStyle = '#ffb27a'; c.font = `700 10.5px ${font}`; c.textAlign = 'left'; c.fillText('↓ Urut produktivitas (terbaik di atas)', TX + 8, y + 14, NW - 12);
    y += GH;
    const gTop = y;
    c.fillStyle = '#1e2636'; c.fillRect(TX, y, TW, RH);
    c.fillStyle = '#cbd5e1'; c.font = `700 11.5px ${font}`; c.textAlign = 'left'; c.fillText('#  Store', TX + 8, y + 25);
    c.textAlign = 'center'; cols.forEach(([h], i) => c.fillText(h, TX + NW + CW * i + CW / 2, y + 25));
    list.forEach((r, j) => {
      y += RH;
      c.fillStyle = r.tot ? '#3a2a1c' : j % 2 ? '#161d2b' : '#111827'; c.fillRect(TX, y, TW, RH);
      c.textAlign = 'left'; c.fillStyle = r.tot ? '#ffb27a' : '#f1f5f9'; c.font = `${r.tot ? 800 : 600} 12px ${font}`;
      if (!r.tot) { c.fillStyle = '#94a3b8'; c.font = `700 12px ${font}`; c.fillText(String(j + 1), TX + 8, y + 24); c.fillStyle = '#f1f5f9'; c.font = `600 12px ${font}`; }
      c.fillText(r.n, TX + 30, y + 24);
      c.textAlign = 'center';
      cols.forEach(([, f], i) => {
        const [v, sub, sd] = f(r), x = TX + NW + CW * i + CW / 2;
        if (sd) { c.fillStyle = sd > 0 ? GOOD_BG : BAD_BG; c.fillRect(x - CW / 2 + 3, y + 3, CW - 6, RH - 6); }
        c.fillStyle = sd > 0 ? GOOD : sd < 0 ? BAD : r.tot ? '#ffb27a' : '#f8fafc'; c.font = `700 13px ${font}`; c.fillText(v || '–', x, y + 19, CW - 8);
        c.fillStyle = '#94a3b8'; c.font = `500 9.5px ${font}`; c.fillText(sub || '', x, y + 32, CW - 8);  // tidak terpotong di tepi sel
      });
    });
    c.fillStyle = '#4b5a78';
    GROUPS.forEach(([, a]) => c.fillRect(TX + NW + CW * a - 1, gTop, 2, y + RH - gTop));
    c.textAlign = 'left';
    if (nl.length) {
      let ny = NY;
      c.beginPath(); c.roundRect ? c.roundRect(TX, ny, TW, NH - 6, 12) : c.rect(TX, ny, TW, NH - 6); c.fillStyle = '#1a2232'; c.fill();
      c.fillStyle = '#ffb27a'; c.font = `700 11px ${font}`; c.fillText('Catatan', TX + 14, ny + 20);
      ny += 36;
      nl.forEach((ls) => { ls.forEach((l, i) => { c.fillStyle = i ? '#cbd5e1' : '#e2e8f0'; c.font = `500 10.5px ${font}`; c.fillText((i ? '   ' : '• ') + l, TX + 14, ny); ny += 14; }); ny += 5; });
    }
    c.fillStyle = '#64748b'; c.font = `500 10px ${font}`;
    c.fillText(`Standar: AR Acc 180% · SOB% Acc 8% · AR Operator 30% · AR Bolttech 35% · SOB CNP 3% · Financing vs avg harian tiap store${fDays.length ? ` (${lab(fDays[0])}–${lab(kf)})` : ''}, area ${finStd || '–'} · Trade-in 0 = merah`, TX + 4, FY, TW - 8);
    c.fillText('Urutan store (produktivitas): paling banyak capai standar di atas, seri = rata-rata capaian terhadap standar · Hijau = di atas/sama standar, merah = di bawah · Acc tanpa AirPods & Apple Watch · device = iPhone, iPad, Mac · Sales Review R4', TX + 4, FY + 14, TW - 8);
    const kk = ka || ko || kb;
    return { canvas: cv, name: `review-${mt ? 'mtd' : 'harian'}-${kk}.png`, title: `Review ${mt ? 'MTD' : 'harian'} ` + lab2(kk), label: mt ? 'MTD' : 'Harian' };
  }

  // product mix TecPro 24 bulan = qty 24 bln / qty 12+24+36 bln (data dari acc.json, aturan durasi = dashboard Bolttech)
  const mix = (acc, key) => {
    const a = acc[key];
    if (!a || !(a.t12 + a.t24 + a.t36)) return null;
    const m = mtd(acc, key, ['t12', 't24', 't36']);
    return () => `<div class="ar-tile__m">Mix 24 bln ${pct(a.t24, a.t12 + a.t24 + a.t36)} <span class="ar-tile__s">(${num(a.t24)}/${num(a.t12 + a.t24 + a.t36)}) · MTD ${pct(m.t24, m.t12 + m.t24 + m.t36)}</span></div>`;
  };

  function show(d) {
    if (!(d instanceof Date)) return;
    const k = iso(d);
    data.then((D) => {
      const { bolt, op, acc, fin, stores } = D;
      // tanggal hari ini/mendatang belum punya data (run harian = s/d kemarin): tampilkan tanggal data terakhir
      const top = (map) => Object.keys(map).sort().pop() || '';
      const kb = !bolt[k] && k > top(bolt) ? top(bolt) : k, ko = !op[k] && k > top(op) ? top(op) : k;
      const ka = !acc[k] && k > top(acc) ? top(acc) : k;
      const kf = !fin[k] && k > top(fin) ? top(fin) : k;
      const b = bolt[kb], o = op[ko], a = acc[ka];  // trade-in & CNP hanya di Capture (kf)
      const tag = (x) => x === k ? '' : ` · data ${+x.slice(8)} ${MON[+x.slice(5, 7) - 1]}`;
      // panah kiri/kanan pindah tanggal data (Adee 30 Des): hanya tanggal yang punya data Bolttech/Operator/Acc
      const days = [...new Set([...Object.keys(bolt), ...Object.keys(op), ...Object.keys(acc)])].sort();
      const cur = [kb, ko, ka].sort()[2];
      const prev = days.filter((x) => x < cur).pop(), next = days.find((x) => x > cur);
      const dk = kb < ko ? kb : ko;
      const arrow = (dir, to) => `<button type="button" class="btn-mini-pill ar-day__nav" data-to="${to || ''}" ${to ? '' : 'disabled'} aria-label="${dir < 0 ? 'Tanggal sebelumnya' : 'Tanggal berikutnya'}" title="${dir < 0 ? 'Tanggal sebelumnya' : 'Tanggal berikutnya'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></button>`;
      box.innerHTML = `<div class="ar-day__head"><div class="ar-day__cap">AR coverage Ade Fajri · ${stores} store · data ${+dk.slice(8)} ${MON[+dk.slice(5, 7) - 1]}</div>
        <div class="ar-day__tools">${arrow(-1, prev)}${arrow(1, next)}<button type="button" class="btn-mini-pill ar-day__capbtn r4-capbtn" aria-label="Capture HD" title="Capture HD"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/></svg></button></div></div>
        <div class="ar-day__grid">
          ${tile('AR Bolttech', b, b && mtd(bolt, kb, ['tec', 'dev']), 'tec', 'dev', 'TecPro', 'val', bolt, mix(acc, kb), 0.35)}
          ${tile('AR Operator', o, o && mtd(op, ko, ['qty', 'dev'].concat(...PROV.map(([, x]) => ['r_' + x, 'q_' + x]))), 'qty', 'dev', 'paket', 'rev', op, provs, 0.30)}
          ${accTile(a, a && mtd(acc, ka, ['acc_q', 'acc_v', 'dev', 'omset']), acc, ka, tag(ka))}
        </div>`;
      box.querySelectorAll('.ar-day__nav').forEach((b) => b.addEventListener('click', () => { const t = b.dataset.to; if (t) show(new Date(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8))); }));
      box.querySelector('.ar-day__capbtn').addEventListener('click', () => { data = load(); Promise.all([data, mapImg]).then(([N, M]) => window.r4ShowCapture && window.r4ShowCapture([capture(N, ka, ko, kb, kf, M), capture(N, ka, ko, kb, kf, M, 1)])); });  // 2 gambar: harian + MTD (Adee 27 Des)
    });
  }
  document.addEventListener('cal:pick', (e) => show(e.detail));
  show(window.__calPick);
})();
