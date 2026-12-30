(() => {
  // Dashboard Aksesoris: AR Acc & SOB% Acc, 11 store TSH Ade (data acc/data/acc.json dari tools/build_acc.py, dibuka lock.js)
  // AR Acc = qty aksesori (tanpa AirPods & Apple Watch) / qty device (iPhone, iPad, Mac). SOB% Acc = nilai aksesori / total omset (excl. tax).
  const STD = { ar: 1.8, sob: 0.08 };
  // shortcut: nama 11 store ditulis tetap (sama dengan STORES di tools/build_acc.py); ubah bila STO berubah.
  const NAMES = { X008: 'Lippo Mall Kuta', X009: 'New Teuku Umar', X061: 'Trans Studio Mall', X103: 'Gatot Subroto', X109: 'Living World',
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
  const ar = (o) => div(o.acc_q, o.dev), sob = (o) => div(o.acc_v, o.omset);

  // ---------- data
  let D = null;
  const build = () => {
    const raw = (dash.data('acc').data || []).filter((r) => r && r.date && NAMES[r.code]);
    if (!raw.length) return null;
    const month = raw.map((r) => r.date).sort().pop().slice(0, 7);
    const rows = raw.filter((r) => r.date.startsWith(month));
    const dates = [...new Set(rows.map((r) => r.date))].sort();
    const by = {}; // by[date][code]
    rows.forEach((r) => { (by[r.date] = by[r.date] || {})[r.code] = r; });
    const codes = Object.keys(NAMES);
    const y = +month.slice(0, 4), m = +month.slice(5, 7);
    return { month, dates, by, codes, last: dates[dates.length - 1], dim: new Date(y, m, 0).getDate(), label: BULAN[m - 1] + ' ' + y };
  };
  const data = () => (D = D || build());
  const P = () => { const p = dash.params(), d = data(); return { store: p.store && NAMES[p.store] ? p.store : 'SEMUA', day: p.day && d && d.by[p.day] ? p.day : d && d.last, metric: p.metric === 'sob' ? 'sob' : 'ar' }; };
  const inScope = (c, p) => p.store === 'SEMUA' || p.store === c;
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
  dash.draw('f-store', (el) => { const p = P();
    el.innerHTML = '<option value="SEMUA">Semua (11 store)</option>' + Object.keys(NAMES).map((c) => `<option value="${c}">${esc(NAMES[c])}</option>`).join('');
    el.value = p.store; el.onchange = () => dash.setParams({ store: el.value }); });
  dash.draw('f-day', (el) => { const d = data(); if (!d) return; const p = P();
    el.innerHTML = d.dates.slice().reverse().map((dt) => `<option value="${dt}">${tgl(dt)}</option>`).join('');
    el.value = p.day; el.onchange = () => dash.setParams({ day: el.value }); });
  document.addEventListener('click', (ev) => { const b = ev.target.closest && ev.target.closest('[data-metric]'); if (b) dash.setParams({ metric: b.getAttribute('data-metric') }); });
  dash.draw('metricbtn', (el) => { const p = P(); el.querySelectorAll('[data-metric]').forEach((b) => b.setAttribute('aria-pressed', b.getAttribute('data-metric') === p.metric ? 'true' : 'false')); });

  // ---------- header & ringkasan
  dash.draw('hdr', (el) => { const d = data(); if (!d) { el.textContent = 'Data aksesoris belum ada'; return; } const p = P();
    const k = el.getAttribute('data-k');
    el.textContent = k === 'month' ? d.label : k === 'scope' ? (p.store === 'SEMUA' ? 'TSH Ade Fajri · 11 store' : 'Store ' + NAMES[p.store])
      : k === 'cutoff' ? tgl(d.last) : k === 'day' ? +p.day.slice(8) : k === 'dim' ? d.dim : ''; });

  dash.draw('summary', (el) => { const d = data(); if (!d) { el.textContent = 'Data aksesoris belum tersedia.'; return; } const p = P();
    const m = mtd(d, p), t = dayTot(d, p.day, p), a = ar(m), s = sob(m);
    const needQ = Math.max(0, Math.ceil(STD.ar * m.dev - m.acc_q)), needV = Math.max(0, STD.sob * m.omset - m.acc_v);
    const st = d.codes.filter((c) => inScope(c, p)).map((c) => ({ c, m: mtd(d, p, c) }));
    const okAr = st.filter((x) => (ar(x.m) || 0) >= STD.ar).length, okSob = st.filter((x) => (sob(x.m) || 0) >= STD.sob).length;
    el.innerHTML = `MTD s/d ${tgl(p.day)}: AR Acc <b class="${cls(a, 'ar')}">${pct(a, 0)}</b> (standar 180%) dan SOB% Acc <b class="${cls(s, 'sob')}">${pct(s)}</b> (standar 8%). ` +
      `Tanggal ${tgl(p.day)}: AR <b class="${cls(ar(t), 'ar')}">${pct(ar(t), 0)}</b>, SOB% <b class="${cls(sob(t), 'sob')}">${pct(sob(t))}</b>. ` +
      (st.length > 1 ? `${okAr} dari ${st.length} store di atas standar AR, ${okSob} di atas standar SOB%. ` : '') +
      (needQ ? `Supaya AR MTD 180%, butuh tambahan ${int(needQ)} acc dengan device yang sama. ` : '') +
      (needV ? `Supaya SOB% MTD 8%, butuh tambahan nilai acc ${rp(needV)}.` : ''); });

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
      val_s: () => `rata-rata <b>${rp(div(m.acc_v, m.days))}</b>/hari · <b>${int(m.acc_q)}</b> acc`,
      ar_day: () => `<span class="${cls(ar(t), 'ar')}">${pct(ar(t), 0)}</span>`,
      ar_day_s: () => `<b>${int(t.acc_q)}</b>/<b>${int(t.dev)}</b> · ${delta(ar(t), y && ar(y), 'ar')}`,
      sob_day: () => `<span class="${cls(sob(t), 'sob')}">${pct(sob(t))}</span>`,
      sob_day_s: () => `<b>${rp(t.acc_v)}</b> · ${delta(sob(t), y && sob(y), 'sob')}`,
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
  dash.draw('trend', (el) => { const d = data(); if (!d) return; const p = P(); const k = el.getAttribute('data-k');
    const v = d.dates.map((x) => ({ x, v: (k === 'ar' ? ar : sob)(dayTot(d, x, p)) }));
    const W = Math.max(320, el.clientWidth || 600), H = 220, L = 40, R = 8, T = 16, B = 26;
    const mx = Math.max(STD[k] * 1.3, ...v.map((o) => o.v || 0)), bw = (W - L - R) / d.dim;
    const Y = (x) => T + (H - T - B) * (1 - (x || 0) / mx);
    const ticks = [0, STD[k] / 2, STD[k], mx].filter((t, i, a) => i < 3 || t - a[2] > mx * 0.12);
    let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" class="ac-chart" role="img" aria-label="Tren ${k === 'ar' ? 'AR Acc' : 'SOB% Acc'} harian">`;
    ticks.forEach((t) => { s += `<line x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}" class="ac-grid"/><text x="${L - 6}" y="${Y(t) + 4}" text-anchor="end" class="ac-ax">${pct(t, 0)}</text>`; });
    v.forEach((o) => { const i = +o.x.slice(8) - 1, x = L + i * bw + bw * 0.15, w = bw * 0.7, y = Y(o.v), on = o.x === p.day;
      s += `<rect x="${x}" y="${y}" width="${w}" height="${Math.max(0, H - B - y)}" rx="2" class="${o.v == null ? '' : o.v >= STD[k] ? 'ac-bok' : 'ac-bbad'}${on ? ' ac-on' : ''}"><title>${tgl(o.x)}: ${pct(o.v, k === 'ar' ? 0 : 1)}</title></rect>`; });
    for (let i = 0; i < d.dim; i += d.dim > 20 ? 3 : 1) s += `<text x="${L + i * bw + bw / 2}" y="${H - 8}" text-anchor="middle" class="ac-ax">${i + 1}</text>`;
    s += `<line x1="${L}" x2="${W - R}" y1="${Y(STD[k])}" y2="${Y(STD[k])}" class="ac-std"/><text x="${W - R}" y="${Y(STD[k]) - 4}" text-anchor="end" class="ac-ax ac-stdt">standar ${pct(STD[k], 0)}</text></svg>`;
    el.innerHTML = s; });

  // ---------- tabel per store MTD
  const storeRows = (d, p) => d.codes.filter((c) => inScope(c, p)).map((c) => ({ c, m: mtd(d, p, c), t: (d.by[p.day] || {})[c] || z() }));
  const thSort = (label, key, cur) => `<th class="sortable${cur === key ? ' sorted' : ''}" data-acsort="${key}">${label}</th>`;
  let sortKey = 'ar';
  document.addEventListener('click', (ev) => { const th = ev.target.closest && ev.target.closest('[data-acsort]'); if (th) { sortKey = th.getAttribute('data-acsort'); dash.draw('storetbl'); } });
  dash.draw('storetbl', (el) => { const d = data(); if (!d) return; const p = P();
    const rs = storeRows(d, p); const val = { ar: (r) => ar(r.m) ?? -1, sob: (r) => sob(r.m) ?? -1, acc_v: (r) => r.m.acc_v, dev: (r) => r.m.dev, ard: (r) => ar(r.t) ?? -1 };
    rs.sort((a, b) => val[sortKey](b) - val[sortKey](a));
    const T = rs.reduce((o, r) => add(o, r.m), z()), Td = rs.reduce((o, r) => add(o, r.t), z());
    const row = (name, m, t, extra) => { const g = Math.max(0, Math.ceil(STD.ar * m.dev - m.acc_q));
      return `<tr${extra || ''}><td class="l"><span class="bv-store" title="${esc(name)}">${esc(name)}</span></td><td>${int(m.dev)}</td><td>${int(m.acc_q)}</td><td class="ac-b ${cls(ar(m), 'ar')}">${pct(ar(m), 0)}</td>` +
        `<td>${rp(m.acc_v)}</td><td>${rp(m.omset)}</td><td class="ac-b ${cls(sob(m), 'sob')}">${pct(sob(m))}</td>` +
        `<td class="${cls(ar(t), 'ar')}">${pct(ar(t), 0)}</td><td class="${cls(sob(t), 'sob')}">${pct(sob(t))}</td><td>${g ? '+' + int(g) : '<span class="ac-ok">✓</span>'}</td></tr>`; };
    el.innerHTML = `<table class="bv-tbl"><thead><tr><th class="l">Store</th>${thSort('Device', 'dev', sortKey)}<th>Acc</th>${thSort('AR Acc', 'ar', sortKey)}${thSort('Nilai Acc', 'acc_v', sortKey)}<th>Omset</th>${thSort('SOB%', 'sob', sortKey)}` +
      `${thSort('AR ' + tgl(p.day), 'ard', sortKey)}<th>SOB ${tgl(p.day)}</th><th>Kurang acc</th></tr></thead><tbody>` +
      rs.map((r) => row(NAMES[r.c], r.m, r.t)).join('') + `</tbody>${rs.length > 1 ? `<tfoot>${row('Total Ade', T, Td, ' class="tot"')}</tfoot>` : ''}</table>`; });
  dash.draw('storesub', (el) => { const d = data(); if (!d) return; const p = P(); el.textContent = `MTD 1–${+p.day.slice(8)} ${BLN[+d.month.slice(5) - 1]} · kolom tanggal = ${tgl(p.day)} · "Kurang acc" = tambahan acc agar AR MTD 180%`; });

  // ---------- review harian & mingguan per store (AR atau SOB%)
  const cell = (o, k) => { const v = (k === 'ar' ? ar : sob)(o); return v == null ? '<td class="ac-nil">–</td>' : `<td class="ac-c ${v >= STD[k] ? 'ac-cok' : 'ac-cbad'}">${pct(v, k === 'ar' ? 0 : 1)}</td>`; };
  const matrix = (el, cols, sumOf) => { const d = data(); if (!d) return; const p = P(); const k = p.metric;
    const codes = d.codes.filter((c) => inScope(c, p));
    const head = `<tr><th class="l">Store</th>${cols.map((c) => `<th>${c.label}</th>`).join('')}<th>MTD</th></tr>`;
    const body = codes.map((c) => `<tr><td class="l"><span class="bv-store" title="${esc(NAMES[c])}">${esc(NAMES[c])}</span></td>${cols.map((col) => cell(sumOf(col, c), k)).join('')}${cell(mtd(d, p, c), k)}</tr>`).join('');
    const tot = codes.length > 1 ? `<tfoot><tr class="tot"><td class="l">Total Ade</td>${cols.map((col) => cell(codes.reduce((o, c) => add(o, sumOf(col, c)), z()), k)).join('')}${cell(mtd(d, p), k)}</tr></tfoot>` : '';
    el.innerHTML = `<table class="bv-tbl ac-mx"><thead>${head}</thead><tbody>${body}</tbody>${tot}</table>`; };
  dash.draw('daily', (el) => { const d = data(); if (!d) return; const p = P();
    matrix(el, d.dates.filter((x) => x <= p.day).map((x) => ({ label: +x.slice(8), x })), (col, c) => add(z(), (d.by[col.x] || {})[c] || z())); });
  dash.draw('weekly', (el) => { const d = data(); if (!d) return; const p = P(); const last = +p.day.slice(8), cols = [];
    for (let s = 1; s <= last; s += 7) { const e = Math.min(s + 6, last); cols.push({ label: `M${cols.length + 1}<small class="ac-wk">${s}–${e}</small>`, from: d.month + '-' + String(s).padStart(2, '0'), to: d.month + '-' + String(e).padStart(2, '0') }); }
    matrix(el, cols, (col, c) => sumRange(d, col.from, col.to, p, c)); });
  dash.draw('mxsub', (el) => { const p = P(); el.textContent = (p.metric === 'ar' ? 'AR Acc (standar 180%)' : 'SOB% Acc (standar 8%)') + ' · hijau = di atas standar, merah = di bawah'; });

  // ---------- sorotan
  dash.draw('list', (el) => { const d = data(); if (!d) return; const p = P(); const kind = el.getAttribute('data-kind');
    const rs = storeRows(d, { ...p, store: 'SEMUA' }).filter((r) => r.m.omset > 0);
    const k = kind.startsWith('ar') ? 'ar' : 'sob', f = k === 'ar' ? ar : sob;
    rs.sort((a, b) => (f(b.m) ?? -1) - (f(a.m) ?? -1)); if (kind.endsWith('low')) rs.reverse();
    el.innerHTML = rs.slice(0, 5).map((r) => { const v = f(r.m);
      const note = k === 'ar' ? `${int(r.m.acc_q)}/${int(r.m.dev)}` + (v < STD.ar ? ` · kurang ${int(Math.ceil(STD.ar * r.m.dev - r.m.acc_q))} acc` : '')
        : rp(r.m.acc_v) + (v < STD.sob ? ` · kurang ${rp(STD.sob * r.m.omset - r.m.acc_v)}` : '');
      return `<li><span class="s">${esc(NAMES[r.c])}<small class="ac-note">${note}</small></span><b class="v ${cls(v, k)}">${pct(v, k === 'ar' ? 0 : 1)}</b></li>`; }).join(''); });
})();
