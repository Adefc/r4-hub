(() => {
  // Dashboard Aksesoris: AR Acc & SOB% Acc per store / TSH / territory Region 4 (data acc/data/acc*.json dari tools/build_acc.py, dibuka lock.js)
  // acc*.json = 11 store Ade (histori Okt–Des); acc_r4*.json = semua store R4 (file SLS-007 semua org); per tanggal+store dipakai acc*.json bila ada
  // AR Acc = qty aksesori (tanpa AirPods & Apple Watch) / qty device (iPhone, iPad, Mac). SOB% Acc = nilai aksesori / total omset (excl. tax).
  const STD = { ar: 1.8, sob: 0.08 };
  // shortcut: nama pendek 11 store Ade ditulis tetap; store lain pakai nama sistem dari acc_r4_stores.json.
  const SHORT = { X008: 'Lippo Mall Kuta', X009: 'New Teuku Umar', X061: 'Trans Studio Mall', X103: 'Gatot Subroto', X109: 'Living World',
    X113: 'Kuta Square', X130: 'Seminyak Village', X136: 'Udayana', X140: 'Discovery Mall', X162: 'Gianyar', X181: 'Imam Bonjol' };
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  const div = (a, b) => (b ? a / b : null);
  const pct = (v, d = 1) => (v == null || !isFinite(v) ? '–' : (v * 100).toFixed(d).replace('.', ',') + '%');
  const int = (v) => Math.round(v || 0).toLocaleString('id-ID');
  const rp = (v) => { v = v || 0; const a = Math.abs(v);
    if (a >= 1e9) return (v / 1e9).toFixed(2).replace('.', ',') + ' M';
    if (a >= 1e6) return (v / 1e6).toFixed(1).replace('.', ',') + ' jt';
    return Math.round(v / 1e3).toLocaleString('id-ID') + ' rb'; };
  const tgl = (d) => (+d.slice(8)) + ' ' + BLN[+d.slice(5, 7) - 1];
  const cls = (v, k) => (v == null ? '' : v >= STD[k] ? 'ac-ok' : 'ac-bad');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const z = () => ({ acc_q: 0, acc_v: 0, dev: 0, omset: 0, days: 0 });
  const add = (o, r) => { o.acc_q += r.acc_q || 0; o.acc_v += r.acc_v || 0; o.dev += r.dev || 0; o.omset += r.omset || 0; return o; };
  const ar = (o) => div(o.acc_q, o.dev), sob = (o) => div(o.acc_v, o.omset), apd = (o) => div(o.acc_v, o.dev); // apd = nilai acc per device terjual
  const MF = { ar, sob, apd };

  // ---------- data
  // ---------- store -> TSH -> territory (filter seperti menu lain); kode unit TSH = 'T:' + nama TSH
  const TER_ORDER = ['Bali Nusra', 'Jatim 1', 'Jatim 2', 'Kalimantan'], DEF = { ter: 'Bali Nusra', tsh: 'Ade Fajri' }; // tampilan awal = TSH Ade
  let META = null; const NAMES = {};
  const title = (s) => String(s || '').toLowerCase().replace(/(^|[\s(&.-])([a-z])/g, (x, a, b) => a + b.toUpperCase()).replace(/\bIbox\b/, 'iBox').replace(/\b(Ii|Iii)\b/g, (x) => x.toUpperCase());
  const meta = () => { if (META) return META; const rs = dash.data('stores').data || []; if (!rs.length) return null; META = {};
    rs.forEach((r) => { META[r.code] = { ter: r.ter, tsh: r.tsh }; NAMES[r.code] = SHORT[r.code] || title(r.name);
      META['T:' + r.tsh] = { ter: r.ter, tsh: r.tsh }; NAMES['T:' + r.tsh] = r.tsh; }); return META; };
  const terIdx = (t) => (TER_ORDER.indexOf(t) + 1 || 99);
  // filter aktif: Territory & TSH; TSH = Semua -> baris tabel per TSH (unit 'T'), satu TSH -> per store (unit 'S')
  const SC = () => { const q = dash.params() || {}, m = meta() || {}, ters = new Set(Object.values(m).map((x) => x.ter));
    const ter = q.ter === 'SEMUA' || ters.has(q.ter) ? q.ter : DEF.ter;
    let tsh = typeof q.tsh === 'string' ? q.tsh : ter === DEF.ter ? DEF.tsh : 'SEMUA';
    if (tsh !== 'SEMUA' && !(m['T:' + tsh] && (ter === 'SEMUA' || m['T:' + tsh].ter === ter))) tsh = 'SEMUA';
    const unit = tsh === 'SEMUA' ? 'T' : 'S', store = unit === 'S' && q.store && m[q.store] && m[q.store].tsh === tsh ? q.store : 'SEMUA';
    return { ter, tsh, unit, store }; };
  const UL = () => (SC().unit === 'T' ? 'TSH' : 'Store'), UW = () => (SC().unit === 'T' ? 'TSH' : 'toko');
  const area = (p) => (p.tsh !== 'SEMUA' ? p.tsh : p.ter !== 'SEMUA' ? p.ter : 'Region 4');
  const totL = (p) => 'Total ' + area(p), totN = (n) => `Total (${n} ${UW()})`;
  // baris data: acc*.json + acc_r4*.json (tanggal+store yang sudah ada di file 11 store itu sendiri tidak diambil dari r4); unit 'T' = store dijumlah ke TSH-nya
  // per dataset (31 Des): file 11 store yang belum ikut di-update (atau tidak ada, mis. type) diisi dari r4
  const RC = {};
  const RS = (id, u0) => { const u = u0 || SC().unit, k = id + u; if (RC[k]) return RC[k]; const m = meta(); if (!m) return [];
    const own = dash.data(id).data || [], have = new Set(own.map((r) => r.date + '|' + r.code));
    const r4 = dash.data(id + '_r4').data || [], ix = id === 'acc' ? new Map(r4.map((r) => [r.date + '|' + r.code, r])) : null;
    // acc.json lama tidak punya kolom penetrasi (ip, c_ori, …) sebelum 30 Des: kolom yang tidak ada diisi dari acc_r4 tanggal & store yang sama
    let rs = own.map((r) => (ix && r && ix.has(r.date + '|' + r.code) ? Object.assign({}, ix.get(r.date + '|' + r.code), r) : r))
      .concat(r4.filter((r) => r && !have.has(r.date + '|' + r.code))).filter((r) => r && r.date && m[r.code]);
    if (u === 'T') rs = rs.map((r) => Object.assign({}, r, { code: 'T:' + m[r.code].tsh }));
    if (u === 'T' && id === 'acc') { const g = {}; rs.forEach((r) => { const o = (g[r.date + '|' + r.code] = g[r.date + '|' + r.code] || { date: r.date, code: r.code });
      Object.keys(r).forEach((f) => { if (typeof r[f] === 'number') o[f] = (o[f] || 0) + r[f]; }); }); rs = Object.values(g); }
    return (RC[k] = rs); };
  // Territory = Semua: baris TSH dikelompokkan per territory, baris territory (nama territory saja) di bawah TSH-nya, grand total paling bawah (aturan Adee)
  const BAND = ' class="tot bv-subt"';
  const bands = (items, codeOf, rowFn, bandFn) => { const p = SC(); if (p.ter !== 'SEMUA' || p.unit !== 'T') return items.map((x) => rowFn(x)).join('');
    const ts = [...new Set(items.map((x) => META[codeOf(x)].ter))].sort((a, b) => terIdx(a) - terIdx(b));
    return ts.map((t) => { const g = items.filter((x) => META[codeOf(x)].ter === t); return g.map((x) => rowFn(x)).join('') + bandFn(t, g); }).join(''); };
  const sumObj = (list) => list.reduce((o, r) => { Object.keys(r).forEach((k) => { if (typeof r[k] === 'number') o[k] = (o[k] || 0) + r[k]; }); return o; }, {});

  // data semua bulan (histori Okt–Nov dari SLS-007 histori); bulan tampil = bulan dari last day yang dipilih
  const BB = {}, DM = {};
  const base = () => { const u = SC().unit; if (BB[u]) return BB[u]; const raw = RS('acc');
    const dates = [...new Set(raw.map((r) => r.date))].sort(); return raw.length ? (BB[u] = { raw, dates, last: dates[dates.length - 1] }) : null; };
  const build = (month) => {
    const rows = base().raw.filter((r) => r.date.startsWith(month));
    const dates = [...new Set(rows.map((r) => r.date))].sort();
    const by = {}; // by[date][code]
    rows.forEach((r) => { (by[r.date] = by[r.date] || {})[r.code] = r; });
    const codes = [...new Set(base().raw.map((r) => r.code))];
    const y = +month.slice(0, 4), m = +month.slice(5, 7);
    return { month, dates, by, codes, last: dates[dates.length - 1], dim: new Date(y, m, 0).getDate(), label: BULAN[m - 1] + ' ' + y };
  };
  const data = () => { const b = base(); if (!b) return null; const p = dash.params(), day = p.day && b.dates.includes(p.day) ? p.day : b.last, m = day.slice(0, 7); const k = m + SC().unit; return (DM[k] = DM[k] || build(m)); };
  const P = () => { const p = dash.params(), d = data(); return { ...SC(), day: p.day && d && d.by[p.day] ? p.day : d && d.last, metric: MF[p.metric] ? p.metric : 'ar' }; };
  const LD = () => `last day <small class="ac-wk">${tgl(P().day)}</small>`;
  const inScope = (c, p) => { if (p.store !== 'SEMUA') return p.store === c; const x = META && META[c];
    return !!x && (p.ter === 'SEMUA' || x.ter === p.ter) && (p.tsh === 'SEMUA' || x.tsh === p.tsh); };
  // total per tanggal (ikut filter store); upto = s/d tanggal itu
  const dayTot = (d, date, p) => { const o = z(); d.codes.forEach((c) => { if (inScope(c, p) && d.by[date] && d.by[date][c]) add(o, d.by[date][c]); }); return o; };
  const sumRange = (d, from, to, p, code) => { const o = z(); d.dates.forEach((dt) => { if (dt < from || dt > to) return; const day = d.by[dt] || {};
    let any = false; d.codes.forEach((c) => { if ((code ? c === code : inScope(c, p)) && day[c]) { add(o, day[c]); any = true; } }); if (any) o.days++; }); return o; };
  const mtd = (d, p, code) => sumRange(d, d.dates[0], p.day, p, code);

  // ---------- tema gelap/terang (sama dengan Operator, diingat per browser)
  (() => { const root = document.querySelector('.bv'), b = document.getElementById('op-theme'); if (!root || !b) return;
    const set = (light) => { root.classList.toggle('op-light', light); b.setAttribute('aria-pressed', light ? 'true' : 'false'); };
    try { set(localStorage.getItem('op-theme') === 'light'); } catch (e) { /* storage tidak tersedia */ }
    b.addEventListener('click', () => { const light = !root.classList.contains('op-light'); set(light); try { localStorage.setItem('op-theme', light ? 'light' : 'dark'); } catch (e) { /* abaikan */ } });
  })();

  // ---------- filter
  dash.draw('f-ter', (el) => { const m = meta(); if (!m) return; const p = SC(); const ts = [...new Set(Object.values(m).map((x) => x.ter))].sort((a, b) => terIdx(a) - terIdx(b));
    el.innerHTML = '<option value="SEMUA">Semua (Region 4)</option>' + ts.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
    el.value = p.ter; el.onchange = () => dash.setParams({ ter: el.value, tsh: 'SEMUA', store: 'SEMUA' }); });
  dash.draw('f-tsh', (el) => { const m = meta(); if (!m) return; const p = SC();
    const ts = Object.keys(m).filter((c) => c.startsWith('T:') && (p.ter === 'SEMUA' || m[c].ter === p.ter)).sort((a, b) => terIdx(m[a].ter) - terIdx(m[b].ter) || (a < b ? -1 : 1));
    el.innerHTML = '<option value="SEMUA">Semua TSH</option>' + ts.map((c) => `<option value="${esc(m[c].tsh)}">${esc(m[c].tsh)}</option>`).join('');
    el.value = p.tsh; el.onchange = () => dash.setParams({ tsh: el.value, store: 'SEMUA' }); });
  dash.draw('f-store', (el) => { const d = data(); const p = P();
    const cs = p.unit === 'S' && d ? d.codes.filter((c) => inScope(c, { ...p, store: 'SEMUA' })).sort((a, b) => (NAMES[a] < NAMES[b] ? -1 : 1)) : [];
    el.innerHTML = `<option value="SEMUA">${p.unit === 'T' ? 'Semua (per TSH)' : `Semua (${cs.length} store)`}</option>` + cs.map((c) => `<option value="${c}">${esc(NAMES[c])}</option>`).join('');
    el.disabled = p.unit === 'T'; el.value = p.store; el.onchange = () => dash.setParams({ store: el.value }); });
  dash.draw('f-day', (el) => { const d = data(); if (!d) return; const p = P();
    el.innerHTML = base().dates.slice().reverse().map((dt) => `<option value="${dt}">${tgl(dt)}${dt.slice(0, 7) === base().last.slice(0, 7) ? '' : ' ' + dt.slice(0, 4)}</option>`).join('');
    el.value = p.day; el.onchange = () => dash.setParams({ day: el.value }); });
  document.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('[data-metric]'); if (b) dash.setParams({ metric: b.getAttribute('data-metric') }); });
  dash.draw('metricbtn', (el) => { const p = P(); el.querySelectorAll('[data-metric]').forEach((b) => b.setAttribute('aria-pressed', b.getAttribute('data-metric') === p.metric ? 'true' : 'false')); });

  // ---------- header & ringkasan
  dash.draw('hdr', (el) => { const d = data(); if (!d) { el.textContent = 'Data aksesoris belum ada'; return; } const p = P();
    const k = el.getAttribute('data-k');
    el.textContent = k === 'month' ? d.label : k === 'scope' ? (p.store !== 'SEMUA' ? 'Store ' + NAMES[p.store] : (p.tsh !== 'SEMUA' ? 'TSH ' + p.tsh : area(p) + ' · per TSH') + ` · ${d.codes.filter((c) => inScope(c, p)).length} ${p.unit === 'T' ? 'TSH' : 'store'}`)
      : k === 'cutoff' ? tgl(base().last) : k === 'day' ? +p.day.slice(8) : k === 'dim' ? d.dim : ''; });

  dash.draw('summary', (el) => { const d = data(); if (!d) { el.textContent = 'Data aksesoris belum tersedia.'; return; } const p = P();
    const m = mtd(d, p), t = dayTot(d, p.day, p), a = ar(m), s = sob(m);
    const needQ = Math.max(0, Math.ceil(STD.ar * m.dev - m.acc_q)), needV = Math.max(0, STD.sob * m.omset - m.acc_v);
    const st = d.codes.filter((c) => inScope(c, p)).map((c) => ({ c, m: mtd(d, p, c) }));
    const okAr = st.filter((x) => (ar(x.m) || 0) >= STD.ar).length, okSob = st.filter((x) => (sob(x.m) || 0) >= STD.sob).length;
    el.innerHTML = `MTD s/d ${tgl(p.day)}: AR Acc <b class="${cls(a, 'ar')}">${pct(a, 0)}</b> (standar 180%) dan SOB% Acc <b class="${cls(s, 'sob')}">${pct(s)}</b> (standar 8%). ` +
      `Last day · ${tgl(p.day)}: AR <b class="${cls(ar(t), 'ar')}">${pct(ar(t), 0)}</b>, SOB% <b class="${cls(sob(t), 'sob')}">${pct(sob(t))}</b>. ` +
      (st.length > 1 ? `${okAr} dari ${st.length} ${p.unit === 'T' ? 'TSH' : 'store'} di atas standar AR, ${okSob} di atas standar SOB%. ` : '') +
      (needQ ? `Supaya AR MTD 180%, butuh tambahan ${int(needQ)} acc dengan device yang sama. ` : '') +
      (needV ? `Supaya SOB% MTD 8%, butuh tambahan nilai acc ${rp(needV)}. ` : '') + late(d, p); });
  // catatan bila ada TSH/store yang datanya baru mulai di tengah bulan (MTD-nya belum penuh)
  const late = (d, p) => { const f = {}; d.dates.forEach((dt) => Object.keys(d.by[dt]).forEach((c) => { if (!f[c] && inScope(c, p)) f[c] = dt; }));
    const ls = Object.keys(f).filter((c) => f[c] > d.dates[0]); if (!ls.length) return '';
    const from = ls.map((c) => f[c]).sort()[0];
    return `<br><small class="ac-note">Catatan: data ${ls.length} ${p.unit === 'T' ? 'TSH' : 'store'} (${ls.slice(0, 3).map((c) => esc(NAMES[c])).join(', ')}${ls.length > 3 ? ', …' : ''}) baru ada mulai ${tgl(from)}, jadi MTD-nya belum 1 bulan penuh.</small>`; };

  // ---------- KPI
  dash.draw('kpi', (el) => { const d = data(); if (!d) return; const p = P(); const f = el.getAttribute('data-f');
    const m = mtd(d, p), t = dayTot(d, p.day, p), i = d.dates.indexOf(p.day), y = i > 0 ? dayTot(d, d.dates[i - 1], p) : null;
    const delta = (a, b, k) => { if (a == null || b == null) return ''; const x = (a - b) * 100; return `<b class="${x >= 0 ? 'ac-ok' : 'ac-bad'}">${x >= 0 ? '▲' : '▼'} ${Math.abs(x).toFixed(k === 'ar' ? 0 : 1).replace('.', ',')} poin</b> vs ${tgl(d.dates[i - 1])}`; };
    const H = {
      ar_mtd: () => `<span class="${cls(ar(m), 'ar')}">${pct(ar(m), 0)}</span>`,
      ar_mtd_s: () => `<b>${int(m.acc_q)}</b> acc ÷ <b>${int(m.dev)}</b> device · standar 180%`,
      sob_mtd: () => `<span class="${cls(sob(m), 'sob')}">${pct(sob(m))}</span>`,
      sob_mtd_s: () => `<b>${rp(m.acc_v)}</b> ÷ omset <b>${rp(m.omset)}</b> · standar 8%`,
      val: () => rp(m.acc_v),
      val_s: () => `rata-rata <b>${rp(div(m.acc_v, m.days))}</b>/hari · <b>${apd(m) == null ? '–' : rp(apd(m))}</b>/device`,
      ar_day: () => `<span class="${cls(ar(t), 'ar')}">${pct(ar(t), 0)}</span>`,
      ar_day_s: () => `Last day · <b>${tgl(p.day)}</b> · <b>${int(t.acc_q)}</b>/<b>${int(t.dev)}</b> · ${delta(ar(t), y && ar(y), 'ar')}`,
      sob_day: () => `<span class="${cls(sob(t), 'sob')}">${pct(sob(t))}</span>`,
      sob_day_s: () => `Last day · <b>${tgl(p.day)}</b> · <b>${rp(t.acc_v)}</b> · ${delta(sob(t), y && sob(y), 'sob')}`,
      gap: () => { const n = Math.max(0, Math.ceil(STD.ar * m.dev - m.acc_q)); return n ? '+' + int(n) + ' acc' : '<span class="ac-ok">Tercapai</span>'; },
      gap_s: () => { const v = Math.max(0, STD.sob * m.omset - m.acc_v); return v ? `nilai acc kurang <b>${rp(v)}</b> untuk SOB 8%` : '<b class="ac-ok">SOB% sudah di atas 8%</b>'; },
    };
    el.innerHTML = H[f] ? H[f]() : '—'; });

  // sparkline harian: AR atau SOB% per hari s/d tanggal terpilih, garis putus = standar
  const spark = (el, k) => { const d = data(); if (!d) return; const p = P(); const ds = d.dates.filter((x) => x <= p.day);
    const v = ds.map((x) => (k === 'ar' ? ar : sob)(dayTot(d, x, p))); const W = 200, H = 38, mx = Math.max(STD[k] * 1.25, ...v.map((x) => x || 0));
    const X = (i) => (ds.length < 2 ? W / 2 : (i / (ds.length - 1)) * W), Y = (x) => H - 2 - ((x || 0) / mx) * (H - 4);
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" width="100%" height="100%"><line x1="0" x2="${W}" y1="${Y(STD[k])}" y2="${Y(STD[k])}" stroke="currentColor" stroke-opacity=".45" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>` +
      `<polyline fill="none" stroke="${el.getAttribute('data-color')}" stroke-width="2" vector-effect="non-scaling-stroke" points="${v.map((x, i) => X(i) + ',' + Y(x)).join(' ')}"/></svg>`; };
  dash.draw('spark', (el) => spark(el, el.getAttribute('data-k')));

  // ---------- tren harian (bar per hari, hijau di atas standar, merah di bawah, garis putus = standar)
  // dinamis seperti menu lain: sentuh/geser/hover = tooltip angka hari itu + kolom disorot
  dash.draw('trend', (el) => { const d = data(); if (!d) return; const p = P(); const k = el.getAttribute('data-k');
    const v = d.dates.map((x) => { const o = dayTot(d, x, p); return { x, o, v: (k === 'ar' ? ar : sob)(o) }; });
    const W = Math.max(320, el.clientWidth || 600), H = 220, L = 40, R = 8, T = 16, B = 26;
    const mx = Math.max(STD[k] * 1.3, ...v.map((o) => o.v || 0)), bw = (W - L - R) / d.dim;
    const Y = (x) => T + (H - T - B) * (1 - (x || 0) / mx);
    const ticks = [0, STD[k] / 2, STD[k], mx].filter((t, i, a) => i < 3 || t - a[2] > mx * 0.12);
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" class="ac-chart" role="img" aria-label="Tren ${k === 'ar' ? 'AR Acc' : 'SOB% Acc'} harian">`;
    ticks.forEach((t) => { s += `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}" class="ac-grid"/><text x="${L - 6}" y="${Y(t) + 4}" text-anchor="end" class="ac-ax">${pct(t, 0)}</text>`; });
    s += `<rect class="ac-hl" x="0" y="${T - 6}" width="${bw}" height="${H - B - T + 6}" rx="4" style="opacity:0"/>`;
    v.forEach((o) => { const i = +o.x.slice(8) - 1, x = L + i * bw + bw * 0.15, w = bw * 0.7, y = Y(o.v), on = o.x === p.day;
      s += `<rect x="${x}" y="${y}" width="${w}" height="${Math.max(0, H - B - y)}" rx="2" data-i="${i}" class="${o.v == null ? '' : o.v >= STD[k] ? 'ac-bok' : 'ac-bbad'}${on ? ' ac-on' : ''}"/>`; });
    for (let i = 0; i < d.dim; i += d.dim > 20 ? 3 : 1) s += `<text x="${L + i * bw + bw / 2}" y="${H - 8}" text-anchor="middle" class="ac-ax">${i + 1}</text>`;
    s += `<line x1="${L}" x2="${W - R}" y1="${Y(STD[k])}" y2="${Y(STD[k])}" class="ac-std"/><text x="${W - R}" y="${Y(STD[k]) - 4}" text-anchor="end" class="ac-ax ac-stdt">standar ${pct(STD[k], 0)}</text></svg><div class="bv-tip" hidden></div>`;
    el.innerHTML = s;
    el.__ac = { k, L, bw, W, p, rows: new Map(v.map((o) => [+o.x.slice(8) - 1, o])) };
    if (!el.__acBound) { el.__acBound = true; trendTip(el); } });
  function trendTip(el) {
    const hide = () => { const t = el.querySelector('.bv-tip'), hl = el.querySelector('.ac-hl'); if (t) t.hidden = true; if (hl) hl.style.opacity = 0;
      el.querySelectorAll('rect.ac-hov').forEach((r) => r.classList.remove('ac-hov')); };
    const show = (ev) => { const m = el.__ac, svg = el.querySelector('svg'), t = el.querySelector('.bv-tip'); if (!m || !svg || !t) return;
      const bx = svg.getBoundingClientRect(), sx = (ev.clientX - bx.left) * (m.W / bx.width), i = Math.floor((sx - m.L) / m.bw), o = m.rows.get(i);
      if (!o || o.v == null) return hide();
      const hl = el.querySelector('.ac-hl'); hl.setAttribute('x', m.L + i * m.bw); hl.style.opacity = 1;
      el.querySelectorAll('rect.ac-hov').forEach((r) => r.classList.remove('ac-hov')); const bar = el.querySelector(`rect[data-i="${i}"]`); if (bar) bar.classList.add('ac-hov');
      const gap = (o.v - STD[m.k]) * 100, a = m.k === 'ar';
      const rows = a ? [['AR Acc', pct(o.v, 0)], ['Acc', int(o.o.acc_q)], ['Device', int(o.o.dev)]] : [['SOB% Acc', pct(o.v)], ['Nilai acc', rp(o.o.acc_v)], ['Omset', rp(o.o.omset)]];
      rows.push(['vs standar', `<span class="${o.v >= STD[m.k] ? 'ac-ok' : 'ac-bad'}">${gap >= 0 ? '▲ +' : '▼ '}${gap.toFixed(a ? 0 : 1).replace('.', ',')} poin</span>`]);
      t.innerHTML = `<b>${tgl(o.x)}${m.p.store !== 'SEMUA' ? ' · ' + esc(NAMES[m.p.store]) : ''}</b>` + rows.map(([kk, vv]) => `<div class="r"><span class="k">${kk}</span><span class="v w">${vv}</span></div>`).join('');
      t.hidden = false; const eb = el.getBoundingClientRect(), px = ev.clientX - eb.left, py = ev.clientY - eb.top, tw = t.offsetWidth, th = t.offsetHeight;
      t.style.left = Math.max(0, Math.min(el.clientWidth - tw, px + 12)) + 'px'; t.style.top = Math.max(0, py - th - 12) + 'px'; };
    el.addEventListener('pointermove', show); el.addEventListener('pointerdown', show);
    el.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') hide(); });
    document.addEventListener('pointerdown', (ev) => { if (!el.contains(ev.target)) hide(); }, true); }

  // ---------- tabel per store MTD
  const storeRows = (d, p) => d.codes.filter((c) => inScope(c, p)).map((c) => ({ c, m: mtd(d, p, c), t: (d.by[p.day] || {})[c] || z() }));
  const thSort = (label, key, cur) => `<th class="sortable${cur === key ? ' sorted' : ''}" data-acsort="${key}">${label}</th>`;
  let sortKey = 'ar';
  document.addEventListener('click', (ev) => { const th = ev.target.closest && ev.target.closest('[data-acsort]'); if (th) { sortKey = th.getAttribute('data-acsort'); dash.draw('storetbl'); } });
  dash.draw('storetbl', (el) => { const d = data(); if (!d) return; const p = P();
    const rs = storeRows(d, p); const val = { ar: (r) => ar(r.m) ?? -1, sob: (r) => sob(r.m) ?? -1, acc_v: (r) => r.m.acc_v, dev: (r) => r.m.dev, ard: (r) => ar(r.t) ?? -1, apd: (r) => apd(r.m) ?? -1 };
    rs.sort((a, b) => val[sortKey](b) - val[sortKey](a));
    const T = rs.reduce((o, r) => add(o, r.m), z()), Td = rs.reduce((o, r) => add(o, r.t), z());
    const row = (name, m, t, extra) => { const g = Math.max(0, Math.ceil(STD.ar * m.dev - m.acc_q));
      return `<tr${extra || ''}><td class="l"><span class="bv-store" title="${esc(name)}">${esc(name)}</span></td><td>${int(m.dev)}</td><td>${int(m.acc_q)}</td><td class="ac-b ${cls(ar(m), 'ar')}">${pct(ar(m), 0)}</td>` +
        `<td>${rp(m.acc_v)}</td><td>${rp(m.omset)}</td><td class="ac-b ${cls(sob(m), 'sob')}">${pct(sob(m))}</td><td>${apd(m) == null ? '–' : rp(apd(m))}</td>` +
        `<td class="${cls(ar(t), 'ar')}">${pct(ar(t), 0)}</td><td class="${cls(sob(t), 'sob')}">${pct(sob(t))}</td><td>${g ? '+' + int(g) : '<span class="ac-ok">✓</span>'}</td></tr>`; };
    el.innerHTML = `<table class="bv-tbl"><thead><tr><th class="l">${UL()}</th>${thSort('Device', 'dev', sortKey)}<th>Acc</th>${thSort('AR Acc', 'ar', sortKey)}${thSort('Nilai Acc', 'acc_v', sortKey)}<th>Omset</th>${thSort('SOB%', 'sob', sortKey)}${thSort('Acc/device', 'apd', sortKey)}` +
      `${thSort('AR ' + LD(), 'ard', sortKey)}<th>SOB ${LD()}</th><th>Kurang acc</th></tr></thead><tbody>` +
      bands(rs, (r) => r.c, (r) => row(NAMES[r.c], r.m, r.t), (t, g) => row(t, g.reduce((o, r) => add(o, r.m), z()), g.reduce((o, r) => add(o, r.t), z()), BAND)) + `</tbody>${rs.length > 1 ? `<tfoot>${row(totL(p), T, Td, ' class="tot"')}</tfoot>` : ''}</table>`; });
  dash.draw('storesub', (el) => { const d = data(); if (!d) return; const p = P(); el.textContent = `MTD 1–${+p.day.slice(8)} ${BLN[+d.month.slice(5) - 1]} · last day = ${tgl(p.day)} · "Kurang acc" = tambahan acc agar AR MTD 180%`; });

  // ---------- last day vs rata-rata store itu sendiri (1 s/d sehari sebelum last day), biar store yang kendor kelihatan tanpa nunggu akhir bulan
  // rata-rata = total acc / total device (atau nilai / omset) hari-hari sebelumnya, bukan rata-rata persen per hari (hari sepi tidak menggelembungkan angka)
  const OWN_DROP = 0.8; // merah bila last day < 80% rata-ratanya sendiri (turun >20%)
  const ownCls = (t, a) => (t == null || a == null ? '' : t >= a ? 'ac-ok' : t < a * OWN_DROP ? 'ac-bad' : 'ac-warn');
  const ownGap = (t, a, dec) => (t == null || a == null ? '–' : (t - a >= 0 ? '+' : '') + ((t - a) * 100).toFixed(dec).replace('.', ',') + ' poin');
  const prevDay = (d, p) => d.dates.filter((x) => x < p.day).pop();
  let ownSort = 'ar';
  document.addEventListener('click', (ev) => { const th = ev.target.closest && ev.target.closest('[data-ownsort]'); if (th) { ownSort = th.getAttribute('data-ownsort'); dash.draw('owntbl'); } });
  dash.draw('owntbl', (el) => { const d = data(); if (!d) return; const p = P(), pv = prevDay(d, p);
    if (!pv) { el.innerHTML = '<p class="ac-empty">Belum ada hari sebelumnya untuk dibandingkan.</p>'; return; }
    const rs = d.codes.filter((c) => inScope(c, p)).map((c) => ({ c, t: (d.by[p.day] || {})[c] || z(), a: sumRange(d, d.dates[0], pv, p, c) }));
    const rel = (r, f) => { const t = f(r.t), a = f(r.a); return t == null || !a ? 9 : t / a; };
    rs.sort((x, y) => rel(x, ownSort === 'sob' ? sob : ar) - rel(y, ownSort === 'sob' ? sob : ar));
    const th = (label, key) => `<th class="sortable${ownSort === key ? ' sorted' : ''}" data-ownsort="${key}">${label}</th>`;
    const row = (name, t, a, extra) => `<tr${extra || ''}><td class="l"><span class="bv-store" title="${esc(name)}">${esc(name)}</span></td><td>${int(t.dev)}</td>` +
      `<td class="ac-b ${ownCls(ar(t), ar(a))}">${pct(ar(t), 0)}</td><td>${pct(ar(a), 0)}</td><td class="${ownCls(ar(t), ar(a))}">${ownGap(ar(t), ar(a), 0)}</td>` +
      `<td class="ac-b ${ownCls(sob(t), sob(a))}">${pct(sob(t))}</td><td>${pct(sob(a))}</td><td class="${ownCls(sob(t), sob(a))}">${ownGap(sob(t), sob(a), 1)}</td></tr>`;
    const T = rs.reduce((o, r) => add(o, r.t), z()), A = rs.reduce((o, r) => add(o, r.a), z());
    el.innerHTML = `<table class="bv-tbl"><thead><tr><th class="l">${UL()}</th><th>Device ${LD()}</th>${th('AR ' + LD(), 'ar')}<th>Rata-rata AR</th><th>Selisih AR</th>${th('SOB% ' + LD(), 'sob')}<th>Rata-rata SOB%</th><th>Selisih SOB%</th></tr></thead><tbody>` +
      bands(rs, (r) => r.c, (r) => row(NAMES[r.c], r.t, r.a), (t, g) => row(t, g.reduce((o, r) => add(o, r.t), z()), g.reduce((o, r) => add(o, r.a), z()), BAND)) + `</tbody>${rs.length > 1 ? `<tfoot>${row(totL(p), T, A, ' class="tot"')}</tfoot>` : ''}</table>`; });
  dash.draw('ownsub', (el) => { const d = data(); if (!d) return; const p = P(), pv = prevDay(d, p);
    el.textContent = pv ? `last day ${tgl(p.day)} vs rata-rata 1–${tgl(pv)} store itu sendiri · hijau = di atas rata-ratanya · kuning = sedikit di bawah · merah = turun lebih dari 20%` : ''; });

  // ---------- review harian & mingguan per store (AR atau SOB%)
  // apd tidak punya standar: hijau/merah dibanding rata-rata MTD store (baris) itu sendiri; kolom MTD tanpa warna
  const cell = (o, k, ref) => { const v = MF[k](o); if (v == null) return '<td class="ac-nil">–</td>';
    if (k === 'apd') return `<td class="ac-c${ref == null ? '' : v >= ref ? ' ac-cok' : ' ac-cbad'}">${rp(v)}</td>`;
    return `<td class="ac-c ${v >= STD[k] ? 'ac-cok' : 'ac-cbad'}">${pct(v, k === 'ar' ? 0 : 1)}</td>`; };
  const matrix = (el, cols, sumOf) => { const d = data(); if (!d) return; const p = P(); const k = p.metric;
    const f = MF[k], codes = d.codes.filter((c) => inScope(c, p)).sort((a, b) => (f(mtd(d, p, b)) ?? -1) - (f(mtd(d, p, a)) ?? -1));
    const head = `<tr><th class="l">${UL()}</th>${cols.map((c) => `<th>${c.label}</th>`).join('')}<th>MTD</th></tr>`;
    const body = bands(codes, (c) => c, (c) => `<tr><td class="l"><span class="bv-store" title="${esc(NAMES[c])}">${esc(NAMES[c])}</span></td>${cols.map((col) => cell(sumOf(col, c), k, f(mtd(d, p, c)))).join('')}${cell(mtd(d, p, c), k)}</tr>`,
      (t, g) => { const gm = g.reduce((o, c) => add(o, mtd(d, p, c)), z()); return `<tr${BAND}><td class="l">${esc(t)}</td>${cols.map((col) => cell(g.reduce((o, c) => add(o, sumOf(col, c)), z()), k, f(gm))).join('')}${cell(gm, k)}</tr>`; });
    const tot = codes.length > 1 ? `<tfoot><tr class="tot"><td class="l">${totL(p)}</td>${cols.map((col) => cell(codes.reduce((o, c) => add(o, sumOf(col, c)), z()), k, f(mtd(d, p)))).join('')}${cell(mtd(d, p), k)}</tr></tfoot>` : '';
    el.innerHTML = `<table class="bv-tbl ac-mx"><thead>${head}</thead><tbody>${body}</tbody>${tot}</table>`; };
  dash.draw('daily', (el) => { const d = data(); if (!d) return; const p = P();
    matrix(el, d.dates.filter((x) => x <= p.day).map((x) => ({ label: +x.slice(8), x })), (col, c) => add(z(), (d.by[col.x] || {})[c] || z())); });
  // minggu ISO (Senin–Minggu), nomor dari awal tahun, sama dengan Operator (op-prov.js isoWeek)
  const isoWeek = (x) => { const t = new Date(x + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7) + 3);
    const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 4)); return 1 + Math.round(((t - y) / 864e5 - 3 + ((y.getUTCDay() + 6) % 7)) / 7); };
  dash.draw('weekly', (el) => { const d = data(); if (!d) return; const p = P(); const cols = [];
    d.dates.filter((x) => x <= p.day).forEach((x) => { const w = isoWeek(x), c = cols[cols.length - 1];
      if (c && c.w === w) c.to = x; else cols.push({ w, from: x, to: x }); });
    cols.forEach((c) => { c.label = `W${c.w}<small class="ac-wk">${+c.from.slice(8)}–${+c.to.slice(8)}</small>`; });
    matrix(el, cols, (col, c) => sumRange(d, col.from, col.to, p, c)); });
  dash.draw('mxsub', (el) => { const p = P(); el.textContent = p.metric === 'apd' ? 'Nilai acc per device terjual (nilai acc ÷ device iPhone, iPad, Mac) · hijau = di atas rata-rata MTD store itu, merah = di bawah'
    : (p.metric === 'ar' ? 'AR Acc (standar 180%)' : 'SOB% Acc (standar 8%)') + ' · hijau = di atas standar, merah = di bawah'; });

  // ---------- sorotan
  dash.draw('list', (el) => { const d = data(); if (!d) return; const p = P(); const kind = el.getAttribute('data-kind');
    const rs = storeRows(d, { ...p, store: 'SEMUA' }).filter((r) => r.m.omset > 0);
    const k = kind.startsWith('ar') ? 'ar' : 'sob', f = k === 'ar' ? ar : sob;
    rs.sort((a, b) => (f(b.m) ?? -1) - (f(a.m) ?? -1)); if (kind.endsWith('low')) rs.reverse();
    el.innerHTML = rs.slice(0, 5).map((r) => { const v = f(r.m);
      const note = k === 'ar' ? `${int(r.m.acc_q)}/${int(r.m.dev)}` + (v < STD.ar ? ` · kurang ${int(Math.ceil(STD.ar * r.m.dev - r.m.acc_q))} acc` : '')
        : rp(r.m.acc_v) + (v < STD.sob ? ` · kurang ${rp(STD.sob * r.m.omset - r.m.acc_v)}` : '');
      return `<li><span class="s">${esc(NAMES[r.c])}<small class="ac-note">${note}</small></span><b class="v ${cls(v, k)}">${pct(v, k === 'ar' ? 0 : 1)}</b></li>`; }).join(''); });
  // ---------- Penetrasi Acc per device per store (format contoh Adee 30 Des), MTD s/d tanggal terpilih
  const PG = [['iPhone', [['ip', 'iPhone'], ['c_ori', 'Case ori', 'ip'], ['c_oth', 'Case oth', 'ip'], ['pb', 'PB', 'ip'], ['tg', 'TG', 'ip']]],
    ['AirPods', [['ap', 'Qty'], ['ap_ar', 'AR%'], ['ap_case', 'Case']]],
    ['Apple Watch', [['aw', 'AW'], ['aw_band', 'Band'], ['aw_case', 'Case'], ['aw_ar', 'AR%']]],
    ['MacBook', [['mac', 'Mac'], ['m_slv', 'Sleeve'], ['m_mct', 'MCT'], ['m_hub', 'Hub/adaptor'], ['m_case', 'Case'], ['m_tg', 'TG'], ['mac_ar', 'AR%']]],
    ['iPad', [['ipad', 'iPad'], ['i_pen', 'Pencil'], ['i_kyb', 'Kyb'], ['i_case', 'Case'], ['i_tg', 'TG'], ['ipad_ar', 'AR%']]],
    ['Audio', [['mhl', 'Marshall'], ['hk', 'HK'], ['jbl', 'JBL'], ['aud', 'Total']]],
    ['DJI', [['dji_q', 'Qty'], ['dji_v', 'Value']]]];
  const penSum = (d, p, code) => { const o = {}; d.dates.forEach((dt) => { if (dt > p.day) return; d.codes.forEach((c) => { const r = (d.by[dt] || {})[c];
    if (!r || !(code ? c === code : inScope(c, p))) return; Object.keys(r).forEach((k) => { if (typeof r[k] === 'number') o[k] = (o[k] || 0) + r[k]; }); }); }); return o; };
  const penCells = (o) => { const n = (k) => o[k] || 0, AR = { ap_ar: [n('ap'), n('ip'), 0.12], aw_ar: [n('aw_band') + n('aw_case'), n('aw')],
      mac_ar: [n('m_slv') + n('m_mct') + n('m_hub') + n('m_case') + n('m_tg'), n('mac')], ipad_ar: [n('i_pen') + n('i_kyb') + n('i_case') + n('i_tg'), n('ipad')] };
    return PG.map(([, cols]) => cols.map(([k, , base]) => {
      if (AR[k]) { const [a, b, std] = AR[k], v = div(a, b); return `<td class="ac-b${std != null && v != null ? (v >= std ? ' ac-ok' : ' ac-bad') : ''}">${pct(v, 0)}</td>`; }
      if (k === 'aud') return `<td class="ac-b">${int(n('mhl') + n('hk') + n('jbl'))}</td>`;
      if (k === 'dji_v') return `<td>${n('dji_v') ? rp(n('dji_v')) : '–'}</td>`;
      return `<td>${int(n(k))}</td>` + (base ? `<td class="ac-mut">${pct(div(n(k), n(base)), 0)}</td>` : ''); }).join('')).join(''); };
  dash.draw('pen', (el) => { const d = data(); if (!d) return; const p = P(); const arOf = (c) => ar(mtd(d, p, c)) ?? -1, codes = d.codes.filter((c) => inScope(c, p)).sort((a, b) => arOf(b) - arOf(a)); // urut AR Acc MTD (aturan Adee)
    const h1 = `<tr><th class="l" rowspan="2">${UL()}</th>${PG.map(([g, cols]) => `<th class="ac-grp" colspan="${cols.reduce((t, c) => t + (c[2] ? 2 : 1), 0)}">${g}</th>`).join('')}</tr>`;
    const h2 = `<tr>${PG.map(([, cols]) => cols.map(([, l, base]) => `<th>${l}</th>` + (base ? '<th>%</th>' : '')).join('')).join('')}</tr>`;
    el.innerHTML = `<table class="bv-tbl ac-pen"><thead>${h1}${h2}</thead><tbody>${bands(codes, (c) => c, (c) => `<tr><td class="l"><span class="bv-store">${esc(NAMES[c])}</span></td>${penCells(penSum(d, p, c))}</tr>`, (t, g) => `<tr${BAND}><td class="l">${esc(t)}</td>${penCells(sumObj(g.map((c) => penSum(d, p, c))))}</tr>`)}</tbody>` +
      (codes.length > 1 ? `<tfoot><tr class="tot"><td class="l">${totN(codes.length)}</td>${penCells(penSum(d, p))}</tr></tfoot>` : '') + '</table>'; });
  dash.draw('pensub', (el) => { const d = data(); if (!d) return; const p = P(); el.textContent = `1–${+p.day.slice(8)} ${BLN[+d.month.slice(5) - 1]} · % = per qty iPhone · AR AirPods = AirPods ÷ iPhone (standar 12%) · AR lain = total acc device itu ÷ qty device`; });

  // ---------- Produktivitas ERO (MTD s/d tanggal terpilih)
  let eroSort = 'ar'; const ERO_MIN = 10;
  document.addEventListener('click', (ev) => { const th = ev.target.closest && ev.target.closest('[data-erosort]'); if (th) { eroSort = th.getAttribute('data-erosort'); dash.draw('ero'); } });
  dash.draw('ero', (el) => { const d = data(); if (!d) return; const p = P(); if (p.unit === 'T') { el.innerHTML = '<p class="ac-empty">Pilih satu TSH di filter atas untuk melihat per ERO.</p>'; return; } const E = {};
    RS('ero').forEach((r) => { if (!r.date.startsWith(d.month) || r.date > p.day || !inScope(r.code, p) || !NAMES[r.code]) return;
      const k = r.ero + '|' + r.code, o = (E[k] = E[k] || { ero: r.ero, code: r.code, m: z(), t: z() }); add(o.m, r); if (r.date === p.day) add(o.t, r); });
    const rs = Object.values(E).filter((o) => o.m.omset > 0 || o.m.dev > 0);
    const val = { acc_v: (o) => o.m.acc_v, acc_q: (o) => o.m.acc_q, ar: (o) => ar(o.m) ?? -1, sob: (o) => sob(o.m) ?? -1, dev: (o) => o.m.dev, tv: (o) => o.t.acc_v };
    const th = (l, k) => `<th class="sortable${eroSort === k ? ' sorted' : ''}" data-erosort="${k}">${l}</th>`;
    if (!rs.length) { el.innerHTML = '<p class="ac-empty">Data ERO belum ada untuk periode ini.</p>'; return; }
    // dikelompokkan per store (permintaan Adee 30 Des): baris store = total store, ERO di bawahnya; store & ERO ikut urutan kolom terpilih
    const G = {}; rs.forEach((o) => { (G[o.code] = G[o.code] || { m: z(), t: z(), e: [] }).e.push(o); add(G[o.code].m, o.m); add(G[o.code].t, o.t); });
    const groups = Object.entries(G).sort((a, b) => val[eroSort](b[1]) - val[eroSort](a[1]));
    // peringkat #1–#3 AR & SOB% (seperti Bolttech): semua ERO di filter, min. ERO_MIN device MTD, seri -> device lebih banyak
    const rk = (f) => { const r = new Map(); rs.filter((o) => o.m.dev >= ERO_MIN && f(o.m) != null).sort((a, b) => f(b.m) - f(a.m) || b.m.dev - a.m.dev).slice(0, 3).forEach((o, i) => r.set(o, i + 1)); return r; };
    const RA = rk(ar), RB = rk(sob), badge = (n) => (n ? ` <span class="ac-rk r${n}" title="Peringkat ${n} (min. ${ERO_MIN} device)">#${n}</span>` : '');
    const row = (lead, o, cls_) => `<tr${cls_ ? ` class="${cls_}"` : ''}><td class="l">${lead}</td><td>${int(o.m.dev)}</td><td>${int(o.m.acc_q)}</td>` +
      `<td class="ac-b ${cls(ar(o.m), 'ar')}">${pct(ar(o.m), 0)}${badge(RA.get(o))}</td><td>${rp(o.m.acc_v)}</td><td class="ac-b ${cls(sob(o.m), 'sob')}">${pct(sob(o.m))}${badge(RB.get(o))}</td><td>${o.t.acc_v ? rp(o.t.acc_v) : '–'}</td><td class="${cls(ar(o.t), 'ar')}">${pct(ar(o.t), 0)}</td></tr>`;
    const T = { m: z(), t: z() }; rs.forEach((o) => { add(T.m, o.m); add(T.t, o.t); });
    el.innerHTML = `<table class="bv-tbl"><thead><tr><th class="l">${UL()} / ERO</th>${th('Device', 'dev')}${th('Acc', 'acc_q')}${th('AR Acc', 'ar')}${th('Nilai Acc', 'acc_v')}${th('SOB%', 'sob')}${th('Acc ' + LD(), 'tv')}<th>AR ${LD()}</th></tr></thead><tbody>` +
      groups.map(([c, g]) => row(`<span class="bv-store">${esc(NAMES[c])}</span>`, g, 'op-subtot') +
        g.e.sort((a, b) => val[eroSort](b) - val[eroSort](a)).map((o, i) => row(`<span class="bv-store ac-ero" title="${esc(o.ero)}">${i + 1}. ${esc(o.ero)}</span>`, o)).join('')).join('') +
      `</tbody>${groups.length > 1 ? `<tfoot>${row(totN(groups.length), T, 'tot')}</tfoot>` : ''}</table>`; });

  // ---------- per kategori & brand
  const mixRows = (d, p, from, to) => RS('mix').filter((r) => r.date >= from && r.date <= to && r.date.startsWith(d.month) && inScope(r.code, p) && NAMES[r.code]);
  const group = (rows, key) => { const g = {}; rows.forEach((r) => { const o = (g[r[key]] = g[r[key]] || { q: 0, v: 0 }); o.q += r.q; o.v += r.v; }); return g; };
  const curCat = () => { const c = dash.params().cat; return c || 'Tempered glass'; };
  document.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('[data-cat]'); if (b) dash.setParams({ cat: b.getAttribute('data-cat') }); });
  const mixTable = (label, M, T, tot) => { const keys = Object.keys(M).sort((a, b) => M[b].v - M[a].v);
    const sum = keys.reduce((o, k) => ({ q: o.q + M[k].q, v: o.v + M[k].v }), { q: 0, v: 0 }), st = keys.reduce((o, k) => ({ q: o.q + ((T[k] || {}).q || 0), v: o.v + ((T[k] || {}).v || 0) }), { q: 0, v: 0 });
    return `<table class="bv-tbl"><thead><tr><th class="l">${label}</th><th>Qty</th><th>Nilai</th><th>Kontribusi</th><th>Qty ${LD()}</th><th>Nilai ${LD()}</th></tr></thead><tbody>` +
      keys.map((k) => `<tr${label === 'Kategori' ? ` data-cat="${esc(k)}" class="ac-click${k === curCat() ? ' ac-sel' : ''}"` : ''}><td class="l">${esc(k)}</td><td>${int(M[k].q)}</td><td>${rp(M[k].v)}</td><td class="ac-b">${pct(div(M[k].v, sum.v))}</td><td>${int((T[k] || {}).q)}</td><td>${(T[k] || {}).v ? rp(T[k].v) : '–'}</td></tr>`).join('') +
      `</tbody><tfoot><tr class="tot"><td class="l">${tot}</td><td>${int(sum.q)}</td><td>${rp(sum.v)}</td><td>100%</td><td>${int(st.q)}</td><td>${st.v ? rp(st.v) : '–'}</td></tr></tfoot></table>`; };
  dash.draw('cat', (el) => { const d = data(); if (!d) return; const p = P(); const m = mixRows(d, p, d.dates[0], p.day);
    el.innerHTML = mixTable('Kategori', group(m, 'cat'), group(m.filter((r) => r.date === p.day), 'cat'), 'Total Acc'); });
  dash.draw('catchips', (el) => { const d = data(); if (!d) return; const p = P(); const g = group(mixRows(d, p, d.dates[0], p.day), 'cat'), cur = curCat();
    el.innerHTML = '<span>Kategori</span>' + Object.keys(g).sort((a, b) => g[b].v - g[a].v).map((k) => `<button type="button" class="op-iop" data-cat="${esc(k)}" aria-pressed="${k === cur}">${esc(k)}</button>`).join(''); });
  dash.draw('brand', (el) => { const d = data(); if (!d) return; const p = P(); const c = curCat(); const m = mixRows(d, p, d.dates[0], p.day).filter((r) => r.cat === c);
    el.innerHTML = m.length ? mixTable(c === 'DJI' ? 'Lini produk' : 'Brand', group(m, 'brand'), group(m.filter((r) => r.date === p.day), 'brand'), 'Total ' + esc(c)) : '<p class="ac-empty">Belum ada penjualan kategori ini.</p>'; });
  dash.draw('brandtitle', (el) => { el.firstChild.textContent = (curCat() === 'DJI' ? 'Lini produk: ' : 'Brand: ') + curCat(); });
  dash.draw('catstore', (el) => { const d = data(); if (!d) return; const p = P(); const m = mixRows(d, p, d.dates[0], p.day);
    const cats = Object.entries(group(m, 'cat')).sort((a, b) => b[1].v - a[1].v).map((x) => x[0]), codes = d.codes.filter((c) => inScope(c, p));
    const cellv = (rows) => { const v = rows.reduce((t, r) => t + r.v, 0); return `<td>${v ? rp(v) : '–'}</td>`; };
    el.innerHTML = `<table class="bv-tbl"><thead><tr><th class="l">${UL()}</th>${cats.map((c) => `<th>${esc(c)}</th>`).join('')}<th>Total</th></tr></thead><tbody>` +
      bands(codes, (c) => c, (s) => { const r = m.filter((x) => x.code === s); return `<tr><td class="l"><span class="bv-store">${esc(NAMES[s])}</span></td>${cats.map((c) => cellv(r.filter((x) => x.cat === c))).join('')}<td class="ac-b">${rp(r.reduce((t, x) => t + x.v, 0))}</td></tr>`; },
        (t, g) => { const r = m.filter((x) => g.includes(x.code)); return `<tr${BAND}><td class="l">${esc(t)}</td>${cats.map((c) => cellv(r.filter((x) => x.cat === c))).join('')}<td class="ac-b">${rp(r.reduce((tt, x) => tt + x.v, 0))}</td></tr>`; }) +
      (codes.length > 1 ? `</tbody><tfoot><tr class="tot"><td class="l">${totL(p)}</td>${cats.map((c) => cellv(m.filter((x) => x.cat === c))).join('')}<td>${rp(m.reduce((t, x) => t + x.v, 0))}</td></tr></tfoot>` : '</tbody>') + '</table>'; });
  // ---------- analisis per struk (nomor POS) per store, klik store = rincian per ERO
  const TK = [['trx', 'Total Trx'], ['td', 'Total Trx Device'], ['dvo', 'Device Only', 1], ['ao', 'Acc Only', 1], ['d12', 'Dev + 1–2 Acc', 1], ['d3', 'Dev + Acc > 2', 1],
    ['dva', 'Dev + VAS Only', 1], ['vo', 'VAS Only', 1], ['gold', 'Golden (Dev+Acc+VAS)', 1], ['apd', 'Avg Acc/Dev'], ['atv_d', 'ATV Dev Only'], ['atv_g', 'ATV Golden']];
  const tsum = (rows) => rows.reduce((o, r) => { Object.keys(r).forEach((k) => { if (typeof r[k] === 'number') o[k] = (o[k] || 0) + r[k]; }); return o; }, {});
  const tval = (o, k) => (k === 'apd' ? div(o.accd, o.devq) : k === 'atv_d' ? div(o.dvo_v, o.dvo) : k === 'atv_g' ? div(o.gold_v, o.gold) : o[k] || 0);
  let trxSort = { k: 'trx', dir: -1 }; const trxOpen = new Set();
  document.addEventListener('click', (ev) => { const th = ev.target.closest && ev.target.closest('[data-trxsort]');
    if (th) { const k = th.getAttribute('data-trxsort'); trxSort = { k, dir: trxSort.k === k ? -trxSort.dir : -1 }; dash.draw('trx'); return; }
    const tr = ev.target.closest && ev.target.closest('[data-trxstore]'); if (tr) { const c = tr.getAttribute('data-trxstore'); trxOpen.has(c) ? trxOpen.delete(c) : trxOpen.add(c); dash.draw('trx'); } });
  const trow = (o, lead, attr) => `<tr${attr || ''}><td class="l">${lead}</td>` + TK.map(([k, , pc]) => { const v = tval(o, k);
    if (k === 'apd') return `<td>${v == null ? '–' : v.toFixed(2).replace('.', ',')}</td>`;
    if (k.startsWith('atv')) return `<td${k === 'atv_g' ? ' class="ac-b"' : ''}>${v == null ? '–' : rp(v)}</td>`;
    return `<td class="${k === 'dvo' ? 'ac-tdvo' : k === 'gold' ? 'ac-tgold' : ''}">${int(v)}${pc ? ` <small class="ac-mut">(${pct(div(v, o.trx), 0)})</small>` : ''}</td>`; }).join('') + '</tr>';
  dash.draw('trx', (el) => { const d = data(); if (!d) return; const p = P();
    const rows = RS('trx').filter((r) => r.date.startsWith(d.month) && r.date <= p.day && inScope(r.code, p) && NAMES[r.code]);
    if (!rows.length) { el.innerHTML = '<p class="ac-empty">Data struk belum ada untuk periode ini.</p>'; return; }
    const st = d.codes.filter((c) => inScope(c, p)).map((c) => ({ c, o: tsum(rows.filter((r) => r.code === c)) })).filter((x) => x.o.trx);
    const sk = (o) => tval(o, trxSort.k) ?? -1; st.sort((a, b) => trxSort.dir * (sk(a.o) - sk(b.o)));
    const head = `<tr><th class="l">${UL()}</th>` + TK.map(([k, l]) => `<th class="sortable${trxSort.k === k ? ' sorted' : ''}" data-trxsort="${k}">${l}${trxSort.k === k ? (trxSort.dir < 0 ? ' ▾' : ' ▴') : ''}</th>`).join('') + '</tr>';
    const body = bands(st, (x) => x.c, ({ c, o }) => { const open = trxOpen.has(c);
      let h = trow(o, `<span class="bv-store">${open ? '▾' : '▸'} ${esc(NAMES[c])}</span>`, ` data-trxstore="${c}" class="ac-click"`);
      if (open) { const E = {}; rows.filter((r) => r.code === c).forEach((r) => { (E[r.ero] = E[r.ero] || []).push(r); });
        Object.entries(E).map(([n, rs]) => [n, tsum(rs)]).sort((a, b) => trxSort.dir * (sk(a[1]) - sk(b[1]))).forEach(([n, eo]) => { h += trow(eo, `<span class="bv-store ac-ero">${esc(n)}</span>`, ' class="ac-erow"'); }); }
      return h; }, (t, g) => trow(tsum(g.map((x) => x.o)), esc(t), BAND));
    el.innerHTML = `<table class="bv-tbl ac-trx"><thead>${head}</thead><tbody>${body}</tbody>${st.length > 1 ? `<tfoot>${trow(tsum(rows), totN(st.length), ' class="tot"')}</tfoot>` : ''}</table>`; });
  dash.draw('trxsub', (el) => { const d = data(); if (!d) return; const p = P(); el.textContent = `1–${+p.day.slice(8)} ${BLN[+d.month.slice(5) - 1]} · ketuk store untuk rincian per ERO · ketuk judul kolom untuk urut turun/naik`; });
  // ---------- SKU terlaris per kategori (urut nilai), ikut pilihan kategori di tabel brand
  dash.draw('sku', (el) => { const d = data(); if (!d) return; const p = P(); const c = curCat();
    const m = RS('sku').filter((r) => r.cat === c && r.date.startsWith(d.month) && r.date <= p.day && inScope(r.code, p) && NAMES[r.code]);
    if (!m.length) { el.innerHTML = '<p class="ac-empty">Belum ada penjualan kategori ini.</p>'; return; }
    const g = group(m, 'sku'), T = group(m.filter((r) => r.date === p.day), 'sku'), keys = Object.keys(g).sort((a, b) => g[b].v - g[a].v), tot = keys.reduce((t, k) => t + g[k].v, 0);
    el.innerHTML = `<table class="bv-tbl"><thead><tr><th class="l">SKU</th><th>Qty</th><th>Nilai</th><th>Kontribusi</th><th>Qty ${LD()}</th></tr></thead><tbody>` +
      keys.slice(0, 20).map((k, i) => `<tr><td class="l"><span class="bv-store ac-sku" title="${esc(k)}">${i + 1}. ${esc(k)}</span></td><td>${int(g[k].q)}</td><td>${rp(g[k].v)}</td><td class="ac-b">${pct(div(g[k].v, tot))}</td><td>${int((T[k] || {}).q)}</td></tr>`).join('') +
      `</tbody><tfoot><tr class="tot"><td class="l">Total ${esc(c)} (${keys.length} SKU)</td><td>${int(keys.reduce((t, k) => t + g[k].q, 0))}</td><td>${rp(tot)}</td><td>100%</td><td>${int(Object.values(T).reduce((t, x) => t + x.q, 0))}</td></tr></tfoot></table>`; });
  dash.draw('skutitle', (el) => { el.firstChild.textContent = 'SKU terlaris: ' + curCat(); });
  // ---------- struk device tanpa Acc per ERO (bahan coaching), per store, urut jumlah device only
  // TSH = Semua: baris per TSH (dikelompokkan territory), tanpa ERO; satu TSH: per store + ERO di bawahnya
  // tanpa Acc = device only + device dengan VAS saja (struk device yang tidak berisi Acc sama sekali)
  const DK = ['td', 'dvo', 'dva', 'd12', 'd3', 'gold'];
  dash.draw('dvo', (el) => { const d = data(); if (!d) return; const p = P();
    const rows = RS('trx').filter((r) => r.date.startsWith(d.month) && r.date <= p.day && inScope(r.code, p) && NAMES[r.code]);
    const G = {}; rows.forEach((r) => { const g = (G[r.code] = G[r.code] || { o: {}, e: {} }); [g.o, (g.e[r.ero] = g.e[r.ero] || {})].forEach((o) => DK.forEach((k) => { o[k] = (o[k] || 0) + (r[k] || 0); })); });
    const groups = Object.entries(G).filter(([, g]) => g.o.td > 0).sort((a, b) => div(b[1].o.dvo + b[1].o.dva, b[1].o.td) - div(a[1].o.dvo + a[1].o.dva, a[1].o.td));
    if (!groups.length) { el.innerHTML = '<p class="ac-empty">Belum ada struk device.</p>'; return; }
    const row = (lead, o, c_) => { const na = (o.dvo || 0) + (o.dva || 0); return `<tr${c_ ? ` class="${c_}"` : ''}><td class="l">${lead}</td><td>${int(o.td)}</td><td class="ac-tdvo">${int(na)}</td><td class="ac-b">${pct(div(na, o.td), 0)}</td><td>${int(o.dvo)}</td><td>${int(o.dva)}</td><td>${int((o.d12 || 0) + (o.d3 || 0))}</td><td class="ac-tgold">${int(o.gold)}</td></tr>`; };
    const sum = (list) => { const T = {}; list.forEach((o) => DK.forEach((k) => { T[k] = (T[k] || 0) + (o[k] || 0); })); return T; };
    const head = `<table class="bv-tbl"><thead><tr><th class="l">${UL()}${p.unit === 'T' ? '' : ' / ERO'}</th><th>Struk device</th><th>Tanpa Acc</th><th>% tanpa Acc</th><th>Device only</th><th>Device + VAS</th><th>Device + Acc</th><th>Golden</th></tr></thead><tbody>`;
    const body = p.unit === 'T'
      ? bands(groups, ([c]) => c, ([c, g]) => row(`<span class="bv-store">${esc(NAMES[c])}</span>`, g.o), (t, gs) => row(esc(t), sum(gs.map(([, g]) => g.o)), 'tot bv-subt'))
      : groups.map(([c, g]) => row(`<span class="bv-store">${esc(NAMES[c])}</span>`, g.o, 'op-subtot') + Object.entries(g.e).filter(([, o]) => o.td > 0).sort((a, b) => b[1].dvo + b[1].dva - a[1].dvo - a[1].dva || b[1].td - a[1].td)
        .map(([n, o], i) => row(`<span class="bv-store ac-ero" title="${esc(n)}">${i + 1}. ${esc(n)}</span>`, o)).join('')).join('');
    el.innerHTML = head + body + `</tbody>${groups.length > 1 ? `<tfoot>${row(totL(p), sum(groups.map(([, g]) => g.o)), 'tot')}</tfoot>` : ''}</table>`; });

  // ---------- AR Acc per tipe device (acc di struk yang sama ikut tipe device terbanyak di struk itu; acc tanpa device terpisah)
  const DT = [['iPhone', 'iPhone'], ['iPad', 'iPad'], ['Mac', 'Mac'], ['lain', 'Device lain']], LAIN = ['HP lain', 'Tablet lain', 'Laptop lain'];
  const tz = () => ({ iPhone: { dev: 0, acc: 0, accv: 0, trx: 0, trxa: 0 }, iPad: { dev: 0, acc: 0, accv: 0, trx: 0, trxa: 0 }, Mac: { dev: 0, acc: 0, accv: 0, trx: 0, trxa: 0 }, lain: { dev: 0, acc: 0, accv: 0, trx: 0, trxa: 0 }, nd: { acc: 0, accv: 0 } });
  const tadd = (o, r) => { const k = r.type === 'Tanpa device' ? 'nd' : LAIN.includes(r.type) ? 'lain' : r.type, x = o[k]; if (!x) return o; Object.keys(x).forEach((f) => { x[f] += r[f] || 0; }); return o; };
  const tmerge = (list) => list.reduce((o, t) => { Object.keys(o).forEach((k) => Object.keys(o[k]).forEach((f) => { o[k][f] += t[k][f]; })); return o; }, tz());
  dash.draw('dtype', (el) => { const d = data(); if (!d) return; const p = P(); const S = {};
    RS('type').forEach((r) => { if (r.date.startsWith(d.month) && r.date <= p.day && inScope(r.code, p) && NAMES[r.code]) tadd((S[r.code] = S[r.code] || tz()), r); });
    const codes = Object.keys(S); if (!codes.length) { el.innerHTML = '<p class="ac-empty">Data tipe device belum ada untuk periode ini.</p>'; return; }
    const showLain = codes.some((c) => S[c].lain.dev > 0), cols = DT.filter(([k]) => k !== 'lain' || showLain);
    const tot = (o) => { const dv = cols.reduce((t, [k]) => t + o[k].dev, 0), ac = cols.reduce((t, [k]) => t + o[k].acc, 0) + o.nd.acc; return div(ac, dv); };
    const row = (lead, o, c_) => `<tr${c_ ? ` class="${c_}"` : ''}><td class="l">${lead}</td>` + cols.map(([k]) => { const x = o[k];
      return `<td>${int(x.dev)}</td><td>${int(x.acc)}</td><td class="ac-b">${pct(div(x.acc, x.dev), 0)}</td><td class="ac-mut">${pct(div(x.trxa, x.trx), 0)}</td>`; }).join('') +
      `<td>${int(o.nd.acc)}</td><td class="ac-b ${cls(tot(o), 'ar')}">${pct(tot(o), 0)}</td></tr>`;
    codes.sort((a, b) => (div(S[b].iPhone.acc, S[b].iPhone.dev) ?? -1) - (div(S[a].iPhone.acc, S[a].iPhone.dev) ?? -1));
    el.innerHTML = `<table class="bv-tbl"><thead><tr><th class="l" rowspan="2">${UL()}</th>${cols.map(([, l]) => `<th class="ac-grp" colspan="4">${l}</th>`).join('')}<th class="ac-grp" colspan="2">Semua</th></tr>` +
      `<tr>${cols.map(() => '<th>Device</th><th>Acc</th><th>AR</th><th>Struk ber-Acc</th>').join('')}<th>Acc tanpa device</th><th>AR Acc</th></tr></thead><tbody>` +
      bands(codes, (c) => c, (c) => row(`<span class="bv-store">${esc(NAMES[c])}</span>`, S[c]), (t, g) => row(esc(t), tmerge(g.map((c) => S[c])), 'tot bv-subt')) +
      `</tbody>${codes.length > 1 ? `<tfoot>${row(totL(p), tmerge(codes.map((c) => S[c])), 'tot')}</tfoot>` : ''}</table>`; });
  dash.draw('dtypesub', (el) => { const d = data(); if (!d) return; const p = P(); el.textContent = `1–${+p.day.slice(8)} ${BLN[+d.month.slice(5) - 1]} · AR = acc di struk device itu ÷ qty device · struk ber-Acc = % struk device itu yang berisi Acc · acc tanpa device dihitung di AR total saja · urut AR iPhone`; });

  // ---------- bulan ini vs bulan lalu (periode sama: tanggal 1 s/d last day)
  const prevMonth = (m) => { const y = +m.slice(0, 4), mo = +m.slice(5, 7); return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`; };
  const momDays = (d, p) => { const pm = prevMonth(d.month); return { pm, to: pm + p.day.slice(7) }; };
  dash.draw('mom', (el) => { const d = data(); if (!d) return; const p = P(); const { pm, to } = momDays(d, p);
    const prev = RS('acc').filter((r) => r.date.startsWith(pm) && r.date <= to && NAMES[r.code]);
    if (!prev.length) { el.innerHTML = `<p class="ac-empty">Data Acc ${BULAN[+pm.slice(5) - 1]} belum ada (data Acc mulai ${tgl(base().dates[0])} ${base().dates[0].slice(0, 4)}).</p>`; return; }
    const codes = d.codes.filter((c) => inScope(c, p)); const P0 = (c) => prev.filter((r) => (c ? r.code === c : inScope(r.code, p))).reduce((o, r) => add(o, r), z());
    const dl = (a, b, k) => { if (a == null || b == null) return '<td>–</td>'; const x = (a - b) * 100; return `<td class="ac-b ${x > 0 ? 'ac-imp' : 'ac-fail'}">${x > 0 ? '+' : ''}${x.toFixed(k === 'ar' ? 0 : 1).replace('.', ',')}</td>`; };
    const row = (lead, m, o, c_) => `<tr${c_ ? ` class="${c_}"` : ''}><td class="l">${lead}</td><td class="${cls(ar(m), 'ar')}">${pct(ar(m), 0)}</td><td>${pct(ar(o), 0)}</td>${dl(ar(m), ar(o), 'ar')}<td class="${cls(sob(m), 'sob')}">${pct(sob(m))}</td><td>${pct(sob(o))}</td>${dl(sob(m), sob(o), 'sob')}<td>${rp(m.acc_v)}</td><td>${rp(o.acc_v)}</td></tr>`;
    const rs = codes.map((c) => ({ c, m: mtd(d, p, c), o: P0(c) })).sort((a, b) => (ar(b.m) ?? -1) - (ar(a.m) ?? -1));
    const bl = BLN[+d.month.slice(5) - 1], pl = BLN[+pm.slice(5) - 1];
    el.innerHTML = `<table class="bv-tbl"><thead><tr><th class="l">${UL()}</th><th>AR ${bl}</th><th>AR ${pl}</th><th>Δ poin</th><th>SOB ${bl}</th><th>SOB ${pl}</th><th>Δ poin</th><th>Nilai ${bl}</th><th>Nilai ${pl}</th></tr></thead><tbody>` +
      bands(rs, (r) => r.c, (r) => row(`<span class="bv-store">${esc(NAMES[r.c])}</span>`, r.m, r.o), (t, g) => row(esc(t), g.reduce((o, r) => add(o, r.m), z()), g.reduce((o, r) => add(o, r.o), z()), 'tot bv-subt')) + `</tbody>${rs.length > 1 ? `<tfoot>${row(totL(p), mtd(d, p), P0(), 'tot')}</tfoot>` : ''}</table>`; });
  dash.draw('momcat', (el) => { const d = data(); if (!d) return; const p = P(); const { pm, to } = momDays(d, p);
    const prev = RS('mix').filter((r) => r.date.startsWith(pm) && r.date <= to && inScope(r.code, p) && NAMES[r.code]);
    if (!prev.length) { el.innerHTML = ''; return; }
    const A = group(mixRows(d, p, d.dates[0], p.day), 'cat'), B = group(prev, 'cat'), ks = [...new Set([...Object.keys(A), ...Object.keys(B)])].sort((a, b) => ((A[b] || {}).v || 0) - ((A[a] || {}).v || 0));
    el.innerHTML = '<table class="bv-tbl"><thead><tr><th class="l">Kategori</th><th>Nilai bulan ini</th><th>Nilai bulan lalu</th><th>Tumbuh</th><th>Qty ini</th><th>Qty lalu</th></tr></thead><tbody>' +
      ks.map((k) => { const a = A[k] || { q: 0, v: 0 }, b = B[k] || { q: 0, v: 0 }, g = b.v ? a.v / b.v - 1 : null;
        return `<tr><td class="l">${esc(k)}</td><td>${rp(a.v)}</td><td>${rp(b.v)}</td><td class="ac-b ${g == null ? '' : g > 0 ? 'ac-imp' : 'ac-fail'}">${g == null ? '–' : (g > 0 ? '+' : '') + pct(g, 0)}</td><td>${int(a.q)}</td><td>${int(b.q)}</td></tr>`; }).join('') + '</tbody></table>'; });

  // ---------- penetrasi per model iPhone (acc di struk yang sama), urut AR
  dash.draw('model', (el) => { const d = data(); if (!d) return; const p = P(); const M = {};
    RS('model').forEach((r) => { if (!r.date.startsWith(d.month) || r.date > p.day || !inScope(r.code, p) || !NAMES[r.code]) return;
      const o = (M[r.model] = M[r.model] || { ip: 0, case: 0, tg: 0, chg: 0, pb: 0 }); ['ip', 'case', 'tg', 'chg', 'pb'].forEach((k) => { o[k] += r[k] || 0; }); });
    const arm = (o) => div(o.case + o.tg + o.chg + o.pb, o.ip);
    const key = (o) => (o.ip >= 5 ? 0 : -10) + (arm(o) ?? -1); // model dengan <5 iPhone di bawah, supaya AR 1 unit tidak memimpin
    const rs = Object.entries(M).filter(([, o]) => o.ip > 0).sort((a, b) => key(b[1]) - key(a[1]));
    if (!rs.length) { el.innerHTML = '<p class="ac-empty">Belum ada penjualan iPhone.</p>'; return; }
    const T = rs.reduce((t, [, o]) => { ['ip', 'case', 'tg', 'chg', 'pb'].forEach((k) => { t[k] += o[k]; }); return t; }, { ip: 0, case: 0, tg: 0, chg: 0, pb: 0 });
    const c2 = (o, k) => `<td>${int(o[k])} <small class="ac-mut">(${pct(div(o[k], o.ip), 0)})</small></td>`;
    const row = (lead, o, c_) => `<tr${c_ ? ` class="${c_}"` : ''}><td class="l">${lead}</td><td>${int(o.ip)}</td>${c2(o, 'case')}${c2(o, 'tg')}${c2(o, 'chg')}${c2(o, 'pb')}<td class="ac-b">${pct(arm(o), 0)}</td></tr>`;
    el.innerHTML = '<table class="bv-tbl"><thead><tr><th class="l">Model</th><th>iPhone</th><th>Case</th><th>TG</th><th>Charger</th><th>Powerbank</th><th>AR 4 kategori</th></tr></thead><tbody>' +
      rs.map(([k, o]) => row(esc(k), o)).join('') + `</tbody><tfoot>${row('Total iPhone', T, 'tot')}</tfoot></table>`; });

  // ---------- pasangan produk dalam satu struk
  document.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('[data-pairf]'); if (b) dash.setParams({ pairf: b.getAttribute('data-pairf') }); });
  dash.draw('pairchips', (el) => { const f = dash.params().pairf || 'Semua';
    el.innerHTML = '<span>Berisi</span>' + ['Semua', 'iPhone', 'iPad', 'Mac', 'AirPods', 'Apple Watch', 'Acc saja'].map((k) => `<button type="button" class="op-iop" data-pairf="${k}" aria-pressed="${k === f}">${k}</button>`).join(''); });
  dash.draw('pair', (el) => { const d = data(); if (!d) return; const p = P(); const f = dash.params().pairf || 'Semua', DEV = ['iPhone', 'iPad', 'Mac', 'AirPods', 'Apple Watch'];
    const N = {}; RS('pair').forEach((r) => { if (!r.date.startsWith(d.month) || r.date > p.day || !inScope(r.code, p) || !NAMES[r.code]) return;
      if (f === 'Acc saja' ? DEV.includes(r.a) || DEV.includes(r.b) : f !== 'Semua' && r.a !== f && r.b !== f) return;
      const k = r.a + ' + ' + r.b; N[k] = (N[k] || 0) + r.n; });
    const trx = RS('trx').filter((r) => r.date.startsWith(d.month) && r.date <= p.day && inScope(r.code, p) && NAMES[r.code]).reduce((t, r) => t + r.trx, 0);
    const ks = Object.keys(N).sort((a, b) => N[b] - N[a]).slice(0, 20);
    el.innerHTML = ks.length ? '<table class="bv-tbl"><thead><tr><th class="l">Pasangan</th><th>Struk</th><th>% dari semua struk</th></tr></thead><tbody>' +
      ks.map((k, i) => `<tr><td class="l">${i + 1}. ${esc(k)}</td><td>${int(N[k])}</td><td>${pct(div(N[k], trx))}</td></tr>`).join('') + '</tbody></table>' : '<p class="ac-empty">Belum ada pasangan untuk pilihan ini.</p>'; });
  // ---------- animasi saat terlihat di layar (sama dengan Operator): kartu naik, bar grafik tumbuh, sparkline tergambar; diputar ulang saat scroll balik
  (() => {
    if (!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) || !('IntersectionObserver' in window)) return;
    const sel = '.bv-kpis > .bv-card, .ac-r2 > .bv-card';
    const els = Array.from(document.querySelectorAll(sel)); if (!els.length) return;
    els.forEach((el) => { const sib = Array.from(el.parentElement.children).filter((x) => x.matches(sel)); const k = Math.max(0, sib.indexOf(el));
      el.classList.add('bv-anim'); el.style.transitionDelay = Math.min(k, 6) * 70 + 'ms'; el.style.setProperty('--d', Math.min(k, 6) * 70 + 'ms'); });
    const reveal = (el) => { if (el.classList.contains('in')) return; clearTimeout(el.__acT); el.classList.remove('done'); el.classList.add('in'); el.__acT = setTimeout(() => el.classList.add('done'), 2600); };
    const reset = (el) => { if (!el.classList.contains('in')) return; clearTimeout(el.__acT); el.classList.remove('in', 'done'); };
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) reveal(en.target); else { const r = en.boundingClientRect, h = window.innerHeight || 800; if (r.bottom < 0 || r.top > h) reset(en.target); } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));
  })();
  // ---------- AR & SOB% per ERO, 3 bulan (2 bulan penuh sebelumnya + bulan last day s/d last day), per store
  dash.draw('ero3', (el) => { const d = data(); if (!d) return; const p = P(); if (p.unit === 'T') { el.innerHTML = '<p class="ac-empty">Pilih satu TSH di filter atas untuk melihat per ERO.</p>'; return; } const m2 = d.month, m1 = prevMonth(m2), m0 = prevMonth(m1), MS = [m0, m1, m2];
    const E = {}, S = {};
    RS('ero').forEach((r) => { const mi = MS.indexOf(r.date.slice(0, 7)); if (mi < 0 || (mi === 2 && r.date > p.day) || !inScope(r.code, p) || !NAMES[r.code]) return;
      const k = r.ero + '|' + r.code, o = (E[k] = E[k] || { ero: r.ero, code: r.code, m: [z(), z(), z()] }); add(o.m[mi], r);
      add(((S[r.code] = S[r.code] || [z(), z(), z()]))[mi], r); });
    const rs = Object.values(E).filter((o) => o.m.some((x) => x.dev > 0 || x.omset > 0));
    if (!rs.length) { el.innerHTML = '<p class="ac-empty">Data ERO belum ada.</p>'; return; }
    const lb = MS.map((m) => BLN[+m.slice(5) - 1]);
    const dl = (a, b, k) => { if (a == null || b == null) return '<td>–</td>'; const x = (a - b) * 100; return `<td class="ac-b ${x > 0 ? 'ac-imp' : 'ac-fail'}">${x > 0 ? '▲' : '▼'} ${Math.abs(x).toFixed(k === 'ar' ? 0 : 1).replace('.', ',')}</td>`; };
    const cells = (m) => m.map((x) => `<td class="${cls(ar(x), 'ar')}">${pct(ar(x), 0)}</td>`).join('') + dl(ar(m[2]), ar(m[1]), 'ar') +
      m.map((x) => `<td class="${cls(sob(x), 'sob')}">${pct(sob(x))}</td>`).join('') + dl(sob(m[2]), sob(m[1]), 'sob');
    const key = (m) => ar(m[2]) ?? -1;
    const groups = Object.keys(S).sort((a, b) => key(S[b]) - key(S[a]));
    const T = [z(), z(), z()]; groups.forEach((c) => S[c].forEach((x, i) => add(T[i], x)));
    el.innerHTML = `<table class="bv-tbl"><thead><tr><th class="l" rowspan="2">${UL()} / ERO</th><th class="ac-grp" colspan="4">AR Acc</th><th class="ac-grp" colspan="4">SOB% Acc</th></tr><tr>${lb.map((l) => `<th>${l}</th>`).join('')}<th>Δ ${lb[2]}</th>${lb.map((l) => `<th>${l}</th>`).join('')}<th>Δ ${lb[2]}</th></tr></thead><tbody>` +
      groups.map((c) => `<tr class="op-subtot"><td class="l"><span class="bv-store">${esc(NAMES[c])}</span></td>${cells(S[c])}</tr>` +
        rs.filter((o) => o.code === c).sort((a, b) => key(b.m) - key(a.m)).map((o, i) => `<tr><td class="l"><span class="bv-store ac-ero" title="${esc(o.ero)}">${i + 1}. ${esc(o.ero)}</span></td>${cells(o.m)}</tr>`).join('')).join('') +
      `</tbody>${groups.length > 1 ? `<tfoot><tr class="tot"><td class="l">${totN(groups.length)}</td>${cells(T)}</tr></tfoot>` : ''}</table>`; });
  dash.draw('m3sub', (el) => { const d = data(); if (!d) return; const p = P(); const m1 = prevMonth(d.month), m0 = prevMonth(m1);
    el.textContent = `${BULAN[+m0.slice(5) - 1]} dan ${BULAN[+m1.slice(5) - 1]} penuh, ${BULAN[+d.month.slice(5) - 1]} 1–${+p.day.slice(8)} · Δ = poin naik/turun vs bulan lalu · urut AR bulan ini`; });
  // ---------- AR & SOB% per store, 3 bulan (sama dengan tabel ERO 3 bulan)
  dash.draw('store3', (el) => { const d = data(); if (!d) return; const p = P(); const m2 = d.month, m1 = prevMonth(m2), m0 = prevMonth(m1), MS = [m0, m1, m2];
    const S = {}; base().raw.forEach((r) => { const mi = MS.indexOf(r.date.slice(0, 7)); if (mi < 0 || (mi === 2 && r.date > p.day) || !inScope(r.code, p)) return; add((S[r.code] = S[r.code] || [z(), z(), z()])[mi], r); });
    const lb = MS.map((m) => BLN[+m.slice(5) - 1]), key = (m) => ar(m[2]) ?? -1;
    const dl = (a, b, k) => { if (a == null || b == null) return '<td>–</td>'; const x = (a - b) * 100; return `<td class="ac-b ${x > 0 ? 'ac-imp' : 'ac-fail'}">${x > 0 ? '▲' : '▼'} ${Math.abs(x).toFixed(k === 'ar' ? 0 : 1).replace('.', ',')}</td>`; };
    const cells = (m) => m.map((x) => `<td class="${cls(ar(x), 'ar')}">${pct(ar(x), 0)}</td>`).join('') + dl(ar(m[2]), ar(m[1]), 'ar') +
      m.map((x) => `<td class="${cls(sob(x), 'sob')}">${pct(sob(x))}</td>`).join('') + dl(sob(m[2]), sob(m[1]), 'sob');
    const cs = Object.keys(S).sort((a, b) => key(S[b]) - key(S[a])); const T = [z(), z(), z()]; cs.forEach((c) => S[c].forEach((x, i) => add(T[i], x)));
    el.innerHTML = `<table class="bv-tbl"><thead><tr><th class="l" rowspan="2">${UL()}</th><th class="ac-grp" colspan="4">AR Acc</th><th class="ac-grp" colspan="4">SOB% Acc</th></tr><tr>${lb.map((l) => `<th>${l}</th>`).join('')}<th>Δ ${lb[2]}</th>${lb.map((l) => `<th>${l}</th>`).join('')}<th>Δ ${lb[2]}</th></tr></thead><tbody>` +
      bands(cs, (c) => c, (c) => `<tr><td class="l"><span class="bv-store">${esc(NAMES[c])}</span></td>${cells(S[c])}</tr>`, (t, g) => { const G = [z(), z(), z()]; g.forEach((c) => S[c].forEach((x, i) => add(G[i], x))); return `<tr${BAND}><td class="l">${esc(t)}</td>${cells(G)}</tr>`; }) + `</tbody>${cs.length > 1 ? `<tfoot><tr class="tot"><td class="l">${totN(cs.length)}</td>${cells(T)}</tr></tfoot>` : ''}</table>`; });

  // ---------- Review ala deck "AR ACC, VAS, dan SOB Performance Region 4" (contoh W39, permintaan Adee 1 Jan 2027)
  // LOB = jenis store dari nama store; AR VAS = (TecPro/Samsung Care Plus + kartu operator) ÷ device (kolom tp, op dari build_acc.py).
  // Tabel gabungan (region, territory, TSH, LOB head) mulai tanggal pertama data semua store R4 (acc_r4, 1 Des 2026); store sendiri pakai semua datanya.
  const LOBS = ['Erafone', 'iBox', 'NASA', 'Xiaomi', 'Huawei'];
  const lobOf = (name, code) => { const n = String(name || '').toUpperCase();
    if (/^IBOX/.test(n)) return 'iBox'; if (/^(SES|SAMSUNG|SPS|SEP|SPP)\b/.test(n)) return 'NASA'; if (/^(HUAWEI|HONOR)\b/.test(n)) return 'Huawei';
    if (/^(XIAOMI|MI)\b/.test(n)) return 'Xiaomi'; if (/^(ERAFONE|MEGASTORE)\b/.test(n)) return 'Erafone';
    return n === code ? { X: 'iBox', S: 'NASA', E: 'Erafone', F: 'Erafone', M: 'Erafone' }[code[0]] || null : null; }; // XL Center, Marshall: tidak ikut
  // shortcut: kelas brand Acc ditebak dari nama brand (Apple, Samsung, C Brand = brand HP China); 3rd Party / Lifestyle / Private Label menunggu daftar brand dari Adee
  const CB = new Set(['XIAOMI', 'HUAWEI', 'OPPO', 'VIVO', 'REALME', 'INFINIX', 'TECNO', 'HONOR', 'ITEL', 'IQOO', 'ZTE', 'MOTOROLA', 'REDMI', 'POCO', 'ONEPLUS']);
  const CLS = ['Apple', 'Samsung', 'C Brand', 'Lainnya'];
  const clsOf = (b) => { const u = String(b || '').toUpperCase(); return u === 'APPLE' ? 'Apple' : u === 'SAMSUNG' ? 'Samsung' : CB.has(u) ? 'C Brand' : 'Lainnya'; };
  const HEADS = ['Deni Agus Halim', 'Fajar Fadhillah', 'Nanang Khotib', 'Syahrir'];
  let SIc = null; const SI = () => { if (SIc) return SIc; const rs = dash.data('stores').data || []; if (!rs.length) return {};
    SIc = {}; rs.forEach((r) => { SIc[r.code] = { lob: lobOf(r.name, r.code), head: r.lob, ter: r.ter, tsh: r.tsh }; }); return SIc; };
  const rvZ = () => ({ acc_q: 0, acc_v: 0, dev: 0, omset: 0, vas: 0 });
  const rvAdd = (o, r) => { add(o, r); o.vas += r.vas != null ? r.vas : (r.tp || 0) + (r.op || 0); return o; };
  const vas = (o) => div(o.vas, o.dev);
  let RVs = null, RVr = null;
  const rvRows = () => { const s = RS('acc', 'S'), si = SI(); if (s !== RVs) { RVs = s; RVr = s.filter((r) => si[r.code] && si[r.code].lob); } return RVr; };
  let AFs = null, AF = '9999';
  const aggFrom = () => { const d = dash.data('acc_r4').data || []; if (d !== AFs) { AFs = d; AF = d.reduce((m, r) => (r && r.date && r.date < m ? r.date : m), '9999'); } return AF; };
  const dayAdd = (x, n) => { const t = new Date(x + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
  const monday = (x) => dayAdd(x, -((new Date(x + 'T00:00:00Z').getUTCDay() + 6) % 7));
  const span = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1;
  // periode: bulan (mulai bulan data R4) dan n minggu ISO terakhir s/d last day; from dipotong ke awal data (agg) bila diminta
  const rvMonths = (p, agg) => { const f = agg ? aggFrom() : '2000-01-01', out = []; let m = (agg ? f : rvRows().reduce((a, r) => (r.date < a ? r.date : a), p.day)).slice(0, 7);
    while (m <= p.day.slice(0, 7)) { const y = +m.slice(0, 4), mo = +m.slice(5, 7), dim = new Date(y, mo, 0).getDate(), end = m + '-' + String(dim).padStart(2, '0');
      out.push({ from: (m + '-01') < f ? f : m + '-01', to: end < p.day ? end : p.day, label: BLN[mo - 1], dim, full: end <= p.day });
      m = mo === 12 ? y + 1 + '-01' : y + '-' + String(mo + 1).padStart(2, '0'); } return out; };
  const rvWeeks = (p, n, agg) => { const f = agg ? aggFrom() : '2000-01-01', ms = []; for (let m = monday(p.day); ms.length < n && dayAdd(m, 6) >= f; m = dayAdd(m, -7)) ms.unshift(m);
    return ms.map((m) => { const from = m < f ? f : m, to = dayAdd(m, 6) < p.day ? dayAdd(m, 6) : p.day;
      return { from, to, days: span(from, to), full: from === m && to === dayAdd(m, 6), label: 'W' + isoWeek(m), sub: `${tgl(from)}–${tgl(to)}` }; }); };
  // satu lintasan data: jumlah per kunci untuk rentang tanggal; keyOf(code) boleh mengembalikan array kunci
  const rvSum = (from, to, keyOf) => { const o = {}, si = SI(); rvRows().forEach((r) => { if (r.date < from || r.date > to) return;
    const k = keyOf(r.code, si[r.code]); if (k == null) return; (Array.isArray(k) ? k : [k]).forEach((kk) => { if (kk != null) rvAdd((o[kk] = o[kk] || rvZ()), r); }); }); return o; };
  const inTer = (c, p) => { const x = SI()[c]; return !!x && (p.ter === 'SEMUA' || x.ter === p.ter); };
  const areaT = (p) => (p.ter === 'SEMUA' ? 'Region 4' : p.ter);
  const mtdR = (p) => ({ from: (p.day.slice(0, 8) + '01') < aggFrom() ? aggFrom() : p.day.slice(0, 8) + '01', to: p.day });
  const lobsIn = (o) => LOBS.filter((l) => o['R|' + l] && o['R|' + l].dev > 0); // LOB tanpa device (mis. Xiaomi belum ada di file) disembunyikan
  const lobHead = (first, lobs, sub) => `<tr><th class="l" rowspan="2">${first}</th>${lobs.map((l) => `<th class="ac-grp rv-${l}" colspan="${sub.length}">${l.toUpperCase()}</th>`).join('')}</tr><tr>${lobs.map(() => sub.map((x) => `<th>${x}</th>`).join('')).join('')}</tr>`;
  const low = (v, ref) => (v != null && ref != null && v < ref ? ' class="ac-fail"' : ''); // pink = di bawah angka Region 4 LOB itu (belum ada standar per LOB)
  const c3 = (o, ref) => (!o || (!o.dev && !o.omset) ? '<td class="ac-nil">–</td>'.repeat(3)
    : `<td${low(ar(o), ref && ar(ref))}>${pct(ar(o), 0)}</td><td${low(vas(o), ref && vas(ref))}>${pct(vas(o), 0)}</td><td${low(sob(o), ref && sob(ref))}>${pct(sob(o))}</td>`);
  const grouped = (names, terOf, rowFn, bandFn, p) => { if (p.ter !== 'SEMUA') return names.map(rowFn).join('');
    return TER_ORDER.concat([...new Set(names.map(terOf))].filter((t) => !TER_ORDER.includes(t))).map((t) => { const g = names.filter((n) => terOf(n) === t); return g.length ? g.map(rowFn).join('') + bandFn(t, g) : ''; }).join(''); };
  const tshTer = (t) => (META && META['T:' + t] ? META['T:' + t].ter : '');

  dash.draw('rvsub', (el) => { if (!base()) return; const p = P(), m = mtdR(p);
    el.textContent = `${tgl(m.from)}–${tgl(m.to)} · AR Acc = acc (tanpa AirPods & Apple Watch) ÷ device · AR VaS = (TecPro + kartu operator) ÷ device · SoB Acc = nilai acc ÷ omset (excl. tax) · tabel Region/territory = semua store, tabel TSH & grafik ikut Territory, daftar store ikut Territory, TSH & Store`; });
  document.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('[data-rvp],[data-rvb]'); if (!b) return;
    dash.setParams(b.hasAttribute('data-rvp') ? { rvp: b.getAttribute('data-rvp') } : { rvb: b.getAttribute('data-rvb') }); });
  dash.draw('rvpbtn', (el) => { const v = dash.params().rvp === 'w' ? 'w' : 'm'; el.querySelectorAll('[data-rvp]').forEach((b) => b.setAttribute('aria-pressed', b.getAttribute('data-rvp') === v ? 'true' : 'false')); });

  // grafik tren per LOB (bulanan / mingguan) + tabel angkanya
  const RVM = [['ar', 'AR Acc', ar, 0], ['vas', 'AR VaS', vas, 0], ['sob', 'SoB Acc', sob, 1]];
  const rvPer = (p) => (dash.params().rvp === 'w' ? rvWeeks(p, 4, true) : rvMonths(p, true));
  const rvTrend = (p) => { const per = rvPer(p), all = rvSum(aggFrom(), p.day, (c, x) => 'R|' + x.lob), lobs = lobsIn(all);
    return { per, lobs, S: per.map((q) => rvSum(q.from, q.to, (c, x) => (inTer(c, p) ? x.lob : null))) }; };
  dash.draw('rvchart', (el) => { if (!base()) return; const p = P(), k = el.getAttribute('data-k'), [, label, f, dd] = RVM.find((x) => x[0] === k), t = rvTrend(p);
    const W = Math.max(280, el.clientWidth || 320), H = 170, L = 40, R = 14, T = 12, B = 24, n = t.per.length;
    const vals = t.lobs.map((l) => t.S.map((o) => (o[l] ? f(o[l]) : null))), mx = Math.max(0.01, ...vals.flat().filter((v) => v != null)) * 1.15;
    const X = (i) => (n < 2 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (n - 1)), Y = (v) => T + (H - T - B) * (1 - v / mx);
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" class="ac-chart" role="img" aria-label="${label} per LOB">`;
    [0, mx / 2, mx / 1.15].forEach((v) => { s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="ac-grid"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" class="ac-ax">${pct(v, 0)}</text>`; });
    t.per.forEach((q, i) => { s += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle" class="ac-ax">${q.label}</text>`; });
    t.lobs.forEach((l, j) => { const pts = vals[j].map((v, i) => (v == null ? null : [X(i), Y(v)])).filter(Boolean);
      if (pts.length > 1) s += `<polyline class="rv-ln rv-s-${l}" fill="none" stroke-width="2.5" points="${pts.map((x) => x.join(',')).join(' ')}"/>`;
      pts.forEach(([x, y]) => { s += `<circle class="rv-s-${l}" cx="${x}" cy="${y}" r="3.5"/>`; }); });
    el.innerHTML = s + '</svg>'; });
  dash.draw('rvtrend', (el) => { if (!base()) return; const p = P(), t = rvTrend(p), per = t.per;
    const head = `<tr><th class="l" rowspan="2">LOB · ${esc(areaT(p))}</th>${RVM.map(([, l]) => `<th class="ac-grp" colspan="${per.length}">${l}</th>`).join('')}</tr><tr>${RVM.map(() => per.map((q) => `<th>${q.label}${q.full ? '' : `<small class="ac-wk">${q.sub || 's/d ' + tgl(q.to)}</small>`}</th>`).join('')).join('')}</tr>`;
    el.innerHTML = `<table class="bv-tbl"><thead>${head}</thead><tbody>${t.lobs.map((l) => `<tr><td class="l"><span class="rv-dot rv-s-${l}"></span>${l.toUpperCase()}</td>${RVM.map(([, , f, dd]) => t.S.map((o) => `<td>${o[l] ? pct(f(o[l]), dd) : '–'}</td>`).join('')).join('')}</tr>`).join('')}</tbody></table>`; });

  // Region 4 & territory per LOB (selalu semua store, seperti halaman 2 deck)
  dash.draw('rvlob', (el) => { if (!base()) return; const p = P(), m = mtdR(p), o = rvSum(m.from, m.to, (c, x) => ['R|' + x.lob, x.ter + '|' + x.lob]), lobs = lobsIn(o);
    const ters = TER_ORDER.filter((t) => lobs.some((l) => o[t + '|' + l]));
    el.innerHTML = `<table class="bv-tbl"><thead>${lobHead('Area', lobs, ['AR Acc', 'AR VaS', 'SoB Acc'])}</thead><tbody>` +
      ters.map((t) => `<tr><td class="l">${esc(t)}</td>${lobs.map((l) => c3(o[t + '|' + l], o['R|' + l])).join('')}</tr>`).join('') +
      `</tbody><tfoot><tr class="tot"><td class="l">Region 4</td>${lobs.map((l) => c3(o['R|' + l])).join('')}</tr></tfoot></table>`; });

  // per TSH per LOB (halaman 3 deck), ikut filter Territory
  dash.draw('rvtsh', (el) => { if (!base()) return; const p = P(), m = mtdR(p);
    const o = rvSum(m.from, m.to, (c, x) => ['R|' + x.lob, inTer(c, p) ? x.tsh + '|' + x.lob : null, inTer(c, p) ? 'A|' + x.lob : null, inTer(c, p) ? 'G|' + x.ter + '|' + x.lob : null]), lobs = lobsIn(o);
    const tshs = [...new Set(Object.keys(o).filter((k) => !/^(R|A|G)\|/.test(k)).map((k) => k.split('|')[0]))].sort((a, b) => a.localeCompare(b));
    const row = (name, pre, extra) => `<tr${extra || ''}><td class="l"><span class="bv-store">${esc(name)}</span></td>${lobs.map((l) => c3(o[pre + l], o['R|' + l])).join('')}</tr>`;
    el.innerHTML = `<table class="bv-tbl"><thead>${lobHead('TSH', lobs, ['AR Acc', 'AR VaS', 'SoB Acc'])}</thead><tbody>` +
      grouped(tshs, tshTer, (t) => row(t, t + '|'), (t) => row(t, 'G|' + t + '|', BAND), p) + `</tbody><tfoot>${row(areaT(p), 'A|', ' class="tot"')}</tfoot></table>`; });

  // AR Acc mingguan per TSH per LOB (halaman 4 deck): merah = turun dari minggu sebelumnya
  dash.draw('rvwk', (el) => { if (!base()) return; const p = P(), wk = rvWeeks(p, 4, true);
    const S = wk.map((w) => rvSum(w.from, w.to, (c, x) => ['R|' + x.lob, inTer(c, p) ? x.tsh + '|' + x.lob : null, inTer(c, p) ? 'A|' + x.lob : null, inTer(c, p) ? 'G|' + x.ter + '|' + x.lob : null]));
    const all = rvSum(aggFrom(), p.day, (c, x) => 'R|' + x.lob), lobs = lobsIn(all);
    const tshs = [...new Set(S.flatMap((o) => Object.keys(o)).filter((k) => !/^(R|A|G)\|/.test(k)).map((k) => k.split('|')[0]))].sort((a, b) => a.localeCompare(b));
    const cells = (key) => lobs.map((l) => S.map((o, i) => { const v = o[key + l] ? ar(o[key + l]) : null, pv = i && S[i - 1][key + l] ? ar(S[i - 1][key + l]) : null;
      return v == null ? '<td class="ac-nil">–</td>' : `<td class="${pv != null && v < pv ? 'ac-bad ac-b' : ''}">${pct(v, 0)}</td>`; }).join('')).join('');
    const row = (name, key, extra) => `<tr${extra || ''}><td class="l"><span class="bv-store">${esc(name)}</span></td>${cells(key)}</tr>`;
    el.innerHTML = `<table class="bv-tbl"><thead>${lobHead('TSH', lobs, wk.map((w) => w.label + (w.full ? '' : `<small class="ac-wk">${w.sub}</small>`)))}</thead><tbody>` +
      grouped(tshs, tshTer, (t) => row(t, t + '|'), (t) => row(t, 'G|' + t + '|', BAND), p) + `</tbody><tfoot>${row(areaT(p), 'A|', ' class="tot"')}</tfoot></table>`; });
  dash.draw('rvwksub', (el) => { if (!base()) return; const w = rvWeeks(P(), 4, true); el.textContent = `Minggu Senin–Minggu (${w.map((x) => x.label + ' ' + x.sub).join(' · ')}) · merah = AR turun dari minggu sebelumnya · ikut Territory`; });

  // Nilai Acc per LOB head per kelas brand (halaman 5 deck); Est = proyeksi akhir bulan/minggu dari rata-rata harian; target belum ada
  dash.draw('rvval', (el) => { if (!base()) return; const p = P(), ms = rvMonths(p, true), wk = rvWeeks(p, 4, true), si = SI(), f = aggFrom();
    const mix = RS('mix', 'S').filter((r) => r && r.date >= f && r.date <= p.day && si[r.code] && si[r.code].lob && inTer(r.code, p));
    const sum = (q) => { const o = {}; mix.forEach((r) => { if (r.date < q.from || r.date > q.to) return; const h = si[r.code].head, c = clsOf(r.brand);
      [h + '|', h + '|' + c, 'T|', 'T|' + c].forEach((k) => { o[k] = (o[k] || 0) + (r.v || 0); }); }); return o; };
    const M = ms.map(sum), Wk = wk.map(sum), cm = ms[ms.length - 1], pm = ms.length > 1 ? M[M.length - 2] : null, cw = wk[wk.length - 1], pw = wk.length > 1 && wk[wk.length - 2].full ? Wk[Wk.length - 2] : null;
    const est = (v, q, len) => (v == null ? null : (v / q.days) * len); cm.days = span(cm.from, cm.to);
    const chg = (a, b) => { if (a == null || !b) return '<td class="ac-nil">–</td>'; const x = Math.round((a / b - 1) * 100); return `<td class="ac-b ${x >= 0 ? 'ac-imp' : 'ac-fail'}">${x > 0 ? '+' : ''}${x}%</td>`; };
    const row = (k, label, extra) => { const e = est(M[M.length - 1][k] || 0, cm, cm.full && cm.from.endsWith('-01') ? cm.days : cm.dim), ew = est(Wk[Wk.length - 1][k] || 0, cw, 7);
      return `<tr${extra || ''}><td class="l">${label}</td>${M.map((o) => `<td>${o[k] ? rp(o[k]) : '–'}</td>`).join('')}<td class="ac-b">${rp(e)}</td>${chg(e, pm && pm[k])}` +
        `${Wk.map((o) => `<td>${o[k] ? rp(o[k]) : '–'}</td>`).join('')}<td class="ac-b">${rp(ew)}</td>${chg(ew, pw && pw[k])}</tr>`; };
    const heads = HEADS.concat([...new Set(mix.map((r) => si[r.code].head))].filter((h) => !HEADS.includes(h))).filter((h) => M.some((o) => o[h + '|']));
    const block = (pre, label, extra) => row(pre + '|', esc(label), extra) + CLS.map((c) => row(pre + '|' + c, 'Acc ' + c)).join('');
    el.innerHTML = `<table class="bv-tbl"><thead><tr><th class="l">LOB</th>${ms.map((q) => `<th>${q.label}${q.full ? '' : `<small class="ac-wk">s/d ${tgl(q.to)}</small>`}</th>`).join('')}<th>Est</th><th>MtM</th>` +
      `${wk.map((w) => `<th>${w.label}${w.full ? '' : `<small class="ac-wk">${w.sub}</small>`}</th>`).join('')}<th>Est W</th><th>WtW</th></tr></thead><tbody>` +
      heads.map((h) => block(h, h, ' class="op-subtot"')).join('') + `</tbody><tfoot>${block('T', areaT(p), ' class="tot"')}</tfoot></table>`; });

  // daftar store per LOB (halaman 6–8 deck), ikut Territory/TSH/Store; urut AR Acc MTD
  const rvLobNow = (p, avail) => { const b = dash.params().rvb; return avail.includes(b) ? b : avail[0]; };
  const rvStoreAvail = (p) => { const m = mtdR(p), o = rvSum(m.from, m.to, (c, x) => (inScope(c, p) ? x.lob : null)); return LOBS.filter((l) => o[l] && (o[l].dev || o[l].omset)).sort((a, b) => o[b].dev - o[a].dev); };
  dash.draw('rvbchips', (el) => { if (!base()) return; const p = P(), av = rvStoreAvail(p), cur = rvLobNow(p, av);
    el.innerHTML = '<span>LOB</span>' + av.map((l) => `<button type="button" class="op-iop" data-rvb="${l}" aria-pressed="${l === cur}">${l}</button>`).join(''); });
  dash.draw('rvstore', (el) => { if (!base()) return; const p = P(), av = rvStoreAvail(p), lob = rvLobNow(p, av), si = SI();
    if (!lob) { el.innerHTML = '<p class="ac-empty">Belum ada data store di filter ini.</p>'; return; }
    const m = { from: p.day.slice(0, 8) + '01', to: p.day }, ms = rvMonths(p, false).filter((q) => q.to < m.from), wk = rvWeeks(p, 4, false);
    const key = (c, x) => (x.lob === lob && inScope(c, p) ? c : null), cur = rvSum(m.from, m.to, key), MS = ms.map((q) => rvSum(q.from, q.to, key)), WS = wk.map((w) => rvSum(w.from, w.to, key));
    const ref = rvSum(mtdR(p).from, p.day, (c, x) => (x.lob === lob ? 'R' : null)).R, codes = Object.keys(cur).sort((a, b) => (ar(cur[b]) ?? -1) - (ar(cur[a]) ?? -1));
    const tot = (list) => list.reduce((o, c) => (cur[c] ? rvAdd(o, cur[c]) : o), rvZ()), totOf = (S) => codes.reduce((o, c) => (S[c] ? rvAdd(o, S[c]) : o), rvZ());
    const wkc = (S, c) => S.map((o, i) => { const v = o[c] ? ar(o[c]) : null, pv = i && S[i - 1][c] ? ar(S[i - 1][c]) : null; return v == null ? '<td class="ac-nil">–</td>' : `<td class="${pv != null && v < pv ? 'ac-bad ac-b' : ''}">${pct(v, 0)}</td>`; }).join('');
    const showT = p.tsh === 'SEMUA';
    const row = (name, code, o, mo, wo, extra) => `<tr${extra || ''}><td class="l"><span class="bv-store" title="${esc(name)}">${esc(name)}${code ? ` <small class="ac-mut">${code}</small>` : ''}</span></td>${showT ? `<td class="l">${code ? esc(si[code].tsh) : ''}</td>` : ''}` +
      `<td>${int(o.acc_q)}</td><td>${int(o.dev)}</td><td${low(ar(o), ref && ar(ref))}>${pct(ar(o), 0)}</td><td${low(vas(o), ref && vas(ref))}>${pct(vas(o), 0)}</td><td${low(sob(o), ref && sob(ref))}>${pct(sob(o))}</td>` +
      `${mo.map((x) => `<td>${x && (x.dev || x.omset) ? pct(ar(x), 0) : '–'}</td>`).join('')}${wo}</tr>`;
    el.innerHTML = `<table class="bv-tbl"><thead><tr><th class="l">Store ${lob}</th>${showT ? '<th class="l">TSH</th>' : ''}<th>Acc</th><th>Device</th><th>AR Acc</th><th>AR VaS</th><th>SoB Acc</th>` +
      `${ms.map((q) => `<th>AR ${q.label}</th>`).join('')}${wk.map((w) => `<th>${w.label}${w.full ? '' : `<small class="ac-wk">${w.sub}</small>`}</th>`).join('')}</tr></thead><tbody>` +
      codes.map((c) => row(NAMES[c] || c, c, cur[c], MS.map((S) => S[c]), wkc(WS, c))).join('') + `</tbody>` +
      (codes.length > 1 ? `<tfoot>${row(`Total ${codes.length} store`, '', tot(codes), MS.map(totOf), WS.map((S) => { const v = ar(totOf(S)); return `<td>${pct(v, 0)}</td>`; }).join(''), ' class="tot"')}</tfoot>` : '') + '</table>'; });
  dash.draw('rvstoresub', (el) => { if (!base()) return; const p = P();
    el.textContent = `MTD 1–${tgl(p.day)} · kolom bulan = AR bulan penuh sebelumnya (Okt–Nov hanya 11 store Ade) · minggu Senin–Minggu, merah = AR turun dari minggu sebelumnya · pink = di bawah angka Region 4 LOB ini`; });
})();
