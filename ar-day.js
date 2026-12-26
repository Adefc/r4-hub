// AR Bolttech & AR Operator untuk tanggal yang dipilih di kalender, coverage TSH Ade Fajri (11 store).
// Baca file data yang sama dengan yang di-push run harian, jadi ikut terbarui tanpa langkah tambahan.
(function () {
  const box = document.getElementById('arDay');
  if (!box) return;
  const TSH = 'Ade';
  const PROV = [['Telkomsel', 'tsel'], ['Indosat', 'isat'], ['XL', 'xl']];
  const get = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const rows = (j) => (Array.isArray(j) ? j : j && j.rows) || [];
  const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1).replace('.', ',') + '%' : '–');
  const num = (n) => Math.round(n).toLocaleString('id-ID');
  const rp = (n) => 'Rp ' + (n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' jt' : num(n));
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const data = Promise.all([
    get('bolttech/data/stores.json'), get('bolttech/data/info.json'),
    get('operator/data/storedaily.json'), get('operator/data/stores.json'), get('acc/data/acc.json'),
  ]).then(([bs, bi, od, os, ac]) => {
    const bStores = rows(bs).filter((s) => s.tsh === TSH && s.dd);
    const bInfo = rows(bi)[0] || {};
    // Bolttech: dd = "device/tecpro" per hari, dv = nilai TecPro per hari (indeks 0 = tgl 1)
    const bolt = {};
    const month = (bInfo.cutoff || '').slice(0, 7);
    bStores.forEach((s) => {
      const dd = s.dd.split(';'), dv = (s.dv || '').split(';');
      dd.forEach((x, i) => {
        const [dev, tec] = x.split('/').map(Number);
        const k = `${month}-${String(i + 1).padStart(2, '0')}`;
        const o = (bolt[k] = bolt[k] || { dev: 0, tec: 0, val: 0, n: 0 });
        o.dev += dev || 0; o.tec += tec || 0; o.val += Number(dv[i]) || 0; o.n++;
      });
    });
    const codes = new Set(rows(os).filter((s) => s.tsh === TSH).map((s) => s.code));
    const op = {};
    rows(od).forEach((r) => {
      if (!codes.has(r.code)) return;
      const o = (op[r.date] = op[r.date] || { dev: 0, qty: 0, rev: 0 });
      o.dev += r.dev || 0; o.qty += r.qty_all || 0; o.rev += r.rev_all || 0;
      PROV.forEach(([, k]) => { o['r_' + k] = (o['r_' + k] || 0) + (r['rev_' + k] || 0); o['q_' + k] = (o['q_' + k] || 0) + (r['qty_' + k] || 0); });
    });
    // Aksesori (tools/build_acc.py): baris per tanggal & store, sudah khusus 11 store Ade
    const acc = {};
    rows(ac).forEach((r) => {
      const o = (acc[r.date] = acc[r.date] || { acc_q: 0, acc_v: 0, dev: 0, omset: 0 });
      o.acc_q += r.acc_q; o.acc_v += r.acc_v; o.dev += r.dev; o.omset += r.omset;
    });
    return { bolt, op, acc, stores: bStores.length };
  });

  // jumlah s/d tanggal itu (bulan yang sama)
  const mtd = (map, key, f) => Object.keys(map).filter((k) => k.slice(0, 7) === key.slice(0, 7) && k <= key)
    .reduce((a, k) => { f.forEach((x) => { a[x] = (a[x] || 0) + map[k][x]; }); return a; }, {});

  const MON = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const last = (map) => { const k = Object.keys(map).sort().pop(); return k ? `, data terakhir ${+k.slice(8)} ${MON[+k.slice(5, 7) - 1]}` : ''; };
  const provs = (day, m) => `<div class="ar-prov">${PROV.map(([n, k]) => `<div class="ar-prov__r"><span>${n}</span><b>${rp(day['r_' + k])}</b><span>${num(day['q_' + k])} pkt</span><span class="ar-prov__m">MTD ${rp(m['r_' + k])}</span></div>`).join('')}</div>`;
  const tile = (name, day, m, a, b, unit, val, map, extra) => {
    if (!day) return `<div class="ar-tile"><div class="ar-tile__k">${name}</div><div class="ar-day__empty">Belum ada data${last(map)}</div></div>`;
    const arD = day[b] ? day[a] / day[b] : 0, arM = m[b] ? m[a] / m[b] : 0;
    const cls = !day[b] ? '' : arD >= arM ? 'ar-up' : 'ar-dn';
    return `<div class="ar-tile"><div class="ar-tile__k">${name}</div>
      <div class="ar-tile__v ${cls}">${pct(day[a], day[b])}</div>
      <div class="ar-tile__s">${num(day[a])} ${unit} / ${num(day[b])} device · ${rp(day[val])}</div>
      <div class="ar-tile__m">MTD ${pct(m[a], m[b])} <span class="ar-tile__s">(${num(m[a])}/${num(m[b])})</span></div>${extra ? extra(day, m) : ''}</div>`;
  };

  // AR & SOB aksesori; MTD dihitung dari hari pertama yang ada datanya (Des 2026 mulai pertengahan bulan)
  const accTile = (day, m, map, key, note) => {
    if (!day) return `<div class="ar-tile"><div class="ar-tile__k">AR &amp; SOB% Aksesori</div><div class="ar-day__empty">Belum ada data${last(map)}</div></div>`;
    const first = Object.keys(map).filter((k) => k.slice(0, 7) === key.slice(0, 7)).sort()[0];
    const from = first && +first.slice(8) > 1 ? ` <span class="ar-tile__s">· dari ${+first.slice(8)} ${MON[+first.slice(5, 7) - 1]}</span>` : '';
    const cls = (a, b, ma, mb) => (!b ? '' : a / b >= (mb ? ma / mb : 0) ? 'ar-up' : 'ar-dn');
    return `<div class="ar-tile"><div class="ar-tile__k">AR Aksesori${note}</div>
      <div class="ar-tile__v ${cls(day.acc_q, day.dev, m.acc_q, m.dev)}">${pct(day.acc_q, day.dev)}</div>
      <div class="ar-tile__s">${num(day.acc_q)} aksesori / ${num(day.dev)} device</div>
      <div class="ar-tile__m">MTD ${pct(m.acc_q, m.dev)} <span class="ar-tile__s">(${num(m.acc_q)}/${num(m.dev)})</span>${from}</div></div>
      <div class="ar-tile"><div class="ar-tile__k">SOB% Aksesori${note}</div>
      <div class="ar-tile__v ${cls(day.acc_v, day.omset, m.acc_v, m.omset)}">${pct(day.acc_v, day.omset)}</div>
      <div class="ar-tile__s">${rp(day.acc_v)} / ${rp(day.omset)} omset</div>
      <div class="ar-tile__m">MTD ${pct(m.acc_v, m.omset)} <span class="ar-tile__s">(${rp(m.acc_v)})</span>${from}</div></div>`;
  };

  function show(d) {
    if (!(d instanceof Date)) return;
    const k = iso(d);
    data.then(({ bolt, op, acc, stores }) => {
      // tanggal hari ini/mendatang belum punya data (run harian = s/d kemarin): tampilkan tanggal data terakhir
      const top = (map) => Object.keys(map).sort().pop() || '';
      const kb = !bolt[k] && k > top(bolt) ? top(bolt) : k, ko = !op[k] && k > top(op) ? top(op) : k;
      const ka = !acc[k] && k > top(acc) ? top(acc) : k;
      const b = bolt[kb], o = op[ko], a = acc[ka];
      const tag = (x) => x === k ? '' : ` · data ${+x.slice(8)} ${MON[+x.slice(5, 7) - 1]}`;
      box.innerHTML = `<div class="ar-day__cap">AR coverage Ade Fajri · ${stores} store${tag(kb < ko ? kb : ko)}</div>
        <div class="ar-day__grid">
          ${tile('AR Bolttech', b, b && mtd(bolt, kb, ['tec', 'dev']), 'tec', 'dev', 'TecPro', 'val', bolt)}
          ${tile('AR Operator', o, o && mtd(op, ko, ['qty', 'dev'].concat(...PROV.map(([, x]) => ['r_' + x, 'q_' + x]))), 'qty', 'dev', 'paket', 'rev', op, provs)}
          ${accTile(a, a && mtd(acc, ka, ['acc_q', 'acc_v', 'dev', 'omset']), acc, ka, tag(ka))}
        </div>`;
    });
  }
  document.addEventListener('cal:pick', (e) => show(e.detail));
  show(window.__calPick);
})();
