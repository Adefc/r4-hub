(() => {
  // Analisis provider per store: filter TSH + provider, tabel per store, tenor, review harian (juta + AR%), ranking SKU
  const OP = window.OP;
  const P = () => OP.p();
  const info = () => (OP.rows('info') || [])[0] || null;
  const OPS = ['Telkomsel', 'Indosat', 'XL Axiata'];
  const SDX = { Indosat: 'isat', 'XL Axiata': 'xl', Telkomsel: 'tsel', SEMUA: 'all' };
  const SHORT = { Indosat: 'Indosat', 'XL Axiata': 'XL', Telkomsel: 'Telkomsel', SEMUA: 'Semua' };
  const THR = OP.thr;
  const TENS = ['6 Bulan', '12 Bulan', '24 Bulan'];
  const st = OP.pv = { op: 'SEMUA', tsh: null, sort: 'est_pct', dir: -1, dsort: 'total', ddir: -1, ksort: 'qty', kdir: -1 };

  const pvOp = () => st.op;
  const pvTsh = () => (st.tsh == null ? P().tsh || '' : st.tsh);
  const inScope = (r) => { const p = P(); const t = pvTsh(); return (p.region === 'SEMUA' || r.territory === p.region) && (!t || r.tsh === t); };
  const jt = (v) => { if (!v) return '0'; const x = v / 1e6; return (Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(1)).replace('.', ',') + ' jt'; };
  const arTxt = (q, d) => (d > 0 ? Math.round((q / d) * 100) + '%' : '–');
  const isoWeek = (s) => { const d = new Date(s + 'T00:00:00Z'); const day = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - day + 3);
    const y = new Date(Date.UTC(d.getUTCFullYear(), 0, 4)); return 1 + Math.round(((d - y) / 864e5 - 3 + ((y.getUTCDay() + 6) % 7)) / 7); };
  const fmtDays = (ds) => (ds.length ? (ds.length === 1 ? OP.dshort(ds[0]) : OP.dshort(ds[0]) + ' – ' + OP.dshort(ds[ds.length - 1])) + ' (' + ds.length + ' hari)' : 'belum ada');

  // minggu berjalan (Senin–Minggu, dipotong di batas bulan): target minggu = target bulan × hari minggu itu ÷ hari sebulan
  const addD = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  // butuh/hari: jendela fokus provider bulan ini (OP.focus) kalau ada, kalau tidak minggu berjalan
  const needDays = (i, op) => { const f = OP.focus(op, i); if (f) return f; const wk = weekInfo(i); return wk ? { left: wk.left, label: wk.label + ' (' + wk.left + ' hr)', win: null, note: 'dibagi sisa ' + wk.left + ' hari ' + wk.label + ' (s/d ' + OP.dshort(wk.to) + ')' } : null; };
  function weekInfo(i) {
    if (!i || !i.cutoff) return null; const m0 = i.cutoff.slice(0, 8) + '01', dim = i.days_in_month || 30, mEnd = addD(m0, dim - 1);
    let ref = i.cutoff; const dow = (new Date(ref + 'T00:00:00Z').getUTCDay() + 6) % 7; if (dow === 6 && ref < mEnd) ref = addD(ref, 1);
    const dw = (new Date(ref + 'T00:00:00Z').getUTCDay() + 6) % 7; let from = addD(ref, -dw), to = addD(from, 6);
    if (from < m0) from = m0; if (to > mEnd) to = mEnd;
    const days = Math.round((new Date(to) - new Date(from)) / 864e5) + 1, left = to > i.cutoff ? Math.round((new Date(to) - new Date(i.cutoff)) / 864e5) : 0;
    return { from, to, days, left, f: days / dim, label: 'W' + isoWeek(from) };
  }
  // sortable header cell
  const sortTh = (label, key, cls, s, ks, kd, redraw) => {
    const on = s[ks] === key;
    const th = OP.el('th', ('sortable ' + (cls || '') + (on ? ' sorted' : '')).trim(), label + (on ? (s[kd] < 0 ? ' ↓' : ' ↑') : ''));
    th.tabIndex = 0; th.setAttribute('role', 'button');
    const go = () => { if (s[ks] === key) s[kd] = -s[kd]; else { s[ks] = key; s[kd] = ['store', 'sku'].includes(key) ? 1 : -1; } redraw(); };
    th.addEventListener('click', go); th.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    return th;
  };
  const cmp = (va, vb, dir) => { if (va == null && vb == null) return 0; if (va == null) return 1; if (vb == null) return -1; return (typeof va === 'string' ? va.localeCompare(vb) : va - vb) * dir; };

  // ---------- data per store
  // 1-14 Des ada di dataset *_awal (file Region 4); hari yang sudah ada di dataset utama selalu dipakai dari dataset utama
  // hanya baris bulan berjalan: di Januari, 1-14 Des dari *_awal tidak ikut
  const early = (id) => { const d = dash.data(id); if (d.status === 'loading') return null; if (d.status !== 'ok') return []; const i = info(); if (!i) return null;
    const m = String(i.month || i.cutoff).slice(0, 7); return d.data.filter((x) => !x.date || x.date.slice(0, 7) === m); };
  function sdRows() { const r = OP.rows('storedaily'), e = early('storedaily_awal'); if (!r || !e) return null;
    const have = new Set(r.map((x) => x.date)); return e.length ? r.concat(e.filter((x) => !have.has(x.date))) : r; }
  function skuRows() { const r = OP.rows('storesku'), sd = OP.rows('storedaily'), e = early('storesku_awal'), ed = early('storedaily_awal'); if (!r || !sd || !e || !ed) return null;
    if (!e.length || !ed.length) return r; const eds = new Set(ed.map((x) => x.date)); return sd.some((x) => eds.has(x.date)) ? r : r.concat(e); }
  function storeList() {
    const r = OP.rows('stores'), i = info(); if (!r || !i) return null; const op = pvOp(), wk = weekInfo(i), nd = needDays(i, op), left = nd ? nd.left : 0;
    const sd = sdRows(), wsold = new Map(), sx = SDX[op];
    if (sd && wk) sd.forEach((x) => { if (x.date >= wk.from && x.date <= i.cutoff) wsold.set(x.code, (wsold.get(x.code) || 0) + (x['rev_' + sx] || 0)); });
    const base = r.filter((x) => x.operator === 'SEMUA' && inScope(x));
    const byOp = new Map(); r.forEach((x) => { if (x.operator !== 'SEMUA') byOp.set(x.code + '|' + x.operator, x); });
    const sk = skuRows() || []; const ten = new Map();
    sk.forEach((x) => { if (op !== 'SEMUA' && x.operator !== op) return; if (!OPS.includes(x.operator)) return; let t = ten.get(x.code); if (!t) { t = { '6 Bulan': 0, '12 Bulan': 0, '24 Bulan': 0, unit: 0 }; ten.set(x.code, t); }
      if (t[x.tenor] != null) t[x.tenor] += x.qty || 0; t.unit += x.qty || 0; });
    return base.map((s) => {
      let target, mtd, est, thrT;
      if (op === 'SEMUA') { const rs = OPS.map((o) => byOp.get(s.code + '|' + o)).filter(Boolean);
        target = d3.sum(rs, (x) => x.target || 0); mtd = s.mtd || 0; est = s.est || 0; thrT = d3.sum(rs, (x) => (x.target || 0) * THR[x.operator]); }
      else { const x = byOp.get(s.code + '|' + op) || {}; target = x.target || 0; mtd = x.mtd || 0; est = OP.fx(x, op, i).est || 0; thrT = target * THR[op]; }
      const t = ten.get(s.code) || { '6 Bulan': 0, '12 Bulan': 0, '24 Bulan': 0, unit: 0 };
      const gap = target ? thrT - mtd : null;
      return { code: s.code, store: s.store, tsh: s.tsh, territory: s.territory, target, mtd, ach: target ? mtd / target : null, est, est_pct: target ? est / target : null,
        gap, wt: target * (wk ? wk.f : 0), wthr: thrT * (wk ? wk.f : 0), ws: wsold.get(s.code) || 0,
        need100: target && left > 0 ? Math.max(0, target - mtd) / left : null,
        needthr: target && left > 0 ? Math.max(0, gap) / left : null,
        t6: t['6 Bulan'], t12: t['12 Bulan'], t24: t['24 Bulan'], unit: t.unit };
    });
  }

  // ---------- controls
  dash.draw('pvtsh', (sel) => {
    const r = OP.rows('tsh'), p = P(); const names = r ? [...new Set(r.filter((x) => (p.region === 'SEMUA' || x.territory === p.region) && x.operator === 'SEMUA').sort((a, b) => b.mtd - a.mtd).map((x) => x.tsh))] : [];
    sel.replaceChildren(new Option('Semua TSH', ''), ...names.map((n) => new Option(n, n)));
    const v = pvTsh(); sel.value = names.includes(v) ? v : '';
    sel.onchange = () => { st.tsh = sel.value; redrawAll(); };
  });
  const markOp = () => document.querySelectorAll('.op-pvb[data-pvop]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pvop === st.op ? 'true' : 'false'));
  document.querySelectorAll('.op-pvb[data-pvop]').forEach((b) => b.addEventListener('click', () => { st.op = b.dataset.pvop; markOp(); redrawAll(); }));
  // panel ikut filter Operator di atas saat diganti; tombol Provider panel tetap bisa dipilih sendiri
  document.querySelectorAll('#f-op').forEach((s) => s.addEventListener('change', () => { st.op = s.value; markOp(); redrawAll(); }));
  const redrawAll = () => ['pvsub', 'pvten', 'pvstores', 'pvdsub', 'pvdaily', 'pvsku', 'pvtensub'].forEach((n) => dash.draw(n));

  // ---------- subtitle
  dash.draw('pvsub', (el) => { const i = info(); const op = pvOp(); const nd = needDays(i, op); markOp();
    el.textContent = (op === 'SEMUA' ? 'semua provider · threshold 80%' : SHORT[op] + (nd && nd.win ? ' · ' + nd.win : '') + ' · threshold ' + Math.round(THR[op] * 100) + '%') + (i ? ' · data s/d ' + OP.dshort(i.cutoff) + ' · sisa ' + i.days_left + ' hari' : '') + (nd ? ' · butuh/hari = kekurangan target bulan (100% / threshold) ' + nd.note + (nd.estNote ? ' · ' + nd.estNote : '') : ''); });

  // ---------- tenor summary per provider
  dash.draw('pvten', (el) => {
    const sk = skuRows(), s = OP.rows('stores'); if (!sk || !s) return OP.wait(el, 'storesku');
    const codes = new Set(s.filter((x) => x.operator === 'SEMUA' && inScope(x)).map((x) => x.code));
    const ops = pvOp() === 'SEMUA' ? OPS : [pvOp()];
    const rows = ops.map((o) => { const r = sk.filter((x) => x.operator === o && codes.has(x.code)); const g = { name: SHORT[o], qty: d3.sum(r, (x) => x.qty || 0), rev: d3.sum(r, (x) => x.rev || 0) }; TENS.forEach((t) => { g[t] = d3.sum(r.filter((x) => x.tenor === t), (x) => x.qty || 0); }); return g; });
    const tot = { name: 'TOTAL', qty: d3.sum(rows, (x) => x.qty), rev: d3.sum(rows, (x) => x.rev) }; TENS.forEach((t) => { tot[t] = d3.sum(rows, (x) => x[t]); });
    el.replaceChildren(); const t = OP.el('table', 'bv-tbl op-pvt'); t.setAttribute('data-source', 'storesku');
    const hr = t.createTHead().insertRow(); ['Provider', '6 bulan (unit · %)', '12 bulan (unit · %)', '24 bulan (unit · %)', 'Total unit', 'Total value'].forEach((l, k) => hr.append(OP.el('th', k ? null : 'l', l)));
    const tb = t.createTBody();
    [...rows, ...(rows.length > 1 ? [tot] : [])].forEach((g) => { const tr = tb.insertRow(); if (g === tot) tr.className = 'op-pvtot';
      const c0 = tr.insertCell(); c0.className = 'l'; c0.append(OP.el('b', null, g.name));
      TENS.forEach((tn) => { const c = tr.insertCell(); c.textContent = OP.num(g[tn]) + ' (' + (g.qty ? Math.round(g[tn] / g.qty * 100) : 0) + '%)'; });
      tr.insertCell().append(OP.el('b', null, OP.num(g.qty))); tr.insertCell().append(OP.el('b', null, OP.rp(g.rev))); });
    el.append(t);
  });

  // ---------- store table
  dash.draw('pvstores', (el) => {
    const d = storeList(); if (!d) return OP.wait(el, 'stores');
    el.replaceChildren(); if (!d.length) { el.append(OP.el('p', 'bv-empty', 'Tidak ada store untuk TSH ini.')); return; }
    const op = pvOp(); const thrLbl = op === 'SEMUA' ? 'threshold' : Math.round(THR[op] * 100) + '%';
    const nd0 = needDays(info(), op); const wkLbl = nd0 ? nd0.label : '';
    d.sort((a, b) => cmp(a[st.sort], b[st.sort], st.dir) || a.store.localeCompare(b.store));
    const t = OP.el('table', 'bv-tbl op-pvt'); t.setAttribute('data-source', 'stores'); t.setAttribute('data-row-key', 'code');
    const hr = t.createTHead().insertRow(); const rd = () => dash.draw('pvstores');
    hr.append(OP.el('th', null, '#'));
    [['Store', 'store', 'l'], ['Target', 'target'], ['MTD', 'mtd'], ['% Ach', 'ach'], ['Estimasi' + (nd0 && nd0.ef ? ' ' + nd0.estL : ''), 'est'], ['% Est' + (nd0 && nd0.ef ? ' ' + nd0.estL : ''), 'est_pct'], ['Gap ke ' + thrLbl, 'gap'], ['Butuh/hari 100% ' + wkLbl, 'need100'], ['Butuh/hari ' + thrLbl + ' ' + wkLbl, 'needthr'], ['6 bln', 't6'], ['12 bln', 't12'], ['24 bln', 't24'], ['Unit', 'unit']]
      .forEach(([l, k, c]) => hr.append(sortTh(l, k, c, st, 'sort', 'dir', rd)));
    const tb = t.createTBody();
    const pc = (v) => OP.el('b', v == null ? 'mute' : v >= 1 ? 'ok' : v >= (op === 'SEMUA' ? 0.8 : THR[op]) ? 'warn' : 'bad', OP.pct(v));
    const line = (x, n, tot) => { const tr = tb.insertRow(); if (tot) tr.className = 'op-pvtot'; else tr.setAttribute('data-key', x.code);
      const add = (v, c) => { const td = tr.insertCell(); if (c) td.className = c; if (v instanceof Node) td.append(v); else td.textContent = v; return td; };
      add(n, 'mute');
      const nm = OP.el('div'); const sn = OP.el('span', 'bv-store', x.store); sn.title = x.store; nm.append(sn); if (!tot) nm.append(OP.el('span', 'bv-tag', x.code)); add(nm, 'l');
      add(x.target ? OP.rp(x.target) : 'tanpa target', x.target ? '' : 'mute'); add(OP.el('b', null, OP.rp(x.mtd))); add(pc(x.ach)); add(OP.rp(x.est)); add(pc(x.est_pct));
      add(x.gap == null ? '—' : x.gap <= 0 ? '(' + OP.rp(-x.gap) + ')' : OP.rp(x.gap), x.gap == null ? 'mute' : x.gap <= 0 ? 'ok' : 'bad');
      const withGap = (v, g) => { const sp = OP.el('span'); sp.append(document.createTextNode(OP.rp(v)), OP.el('small', 'op-gap', ' (gap ' + OP.rp(g) + ')')); return sp; };
      add(x.need100 == null ? '—' : x.need100 <= 0 ? 'tercapai' : withGap(x.need100, x.target - x.mtd), x.need100 == null ? 'mute' : x.need100 <= 0 ? 'ok' : '');
      add(x.needthr == null ? '—' : x.needthr <= 0 ? 'tercapai' : withGap(x.needthr, x.gap), x.needthr == null ? 'mute' : x.needthr <= 0 ? 'ok' : 'warn op-pvhl');
      [x.t6, x.t12, x.t24].forEach((v) => add(OP.num(v), v ? '' : 'op-z')); add(OP.el('b', null, OP.num(x.unit))); };
    const i = info(), ndT = needDays(i, op), left = ndT ? ndT.left : 0;
    const mkTot = (list, label) => { const T = { store: label };
      ['target', 'mtd', 'est', 't6', 't12', 't24', 'unit'].forEach((k) => { T[k] = d3.sum(list, (x) => x[k] || 0); });
      const thrT = d3.sum(list, (x) => (x.target ? x.gap + x.mtd : 0));
      T.ach = T.target ? T.mtd / T.target : null; T.est_pct = T.target ? T.est / T.target : null; T.gap = T.target ? thrT - T.mtd : null;
      T.need100 = T.target && left > 0 ? Math.max(0, T.target - T.mtd) / left : null; T.needthr = T.target && left > 0 ? Math.max(0, T.gap) / left : null; return T; };
    // Territory = Semua dan TSH = Semua: store dikelompokkan per territory, tiap kelompok ditutup subtotal
    const grpd = P().region === 'SEMUA' && !pvTsh() && OP.byTerr; let no = 0;
    (grpd ? OP.byTerr(d, (x) => x.territory) : [[null, d]]).forEach(([T, grp]) => { grp.forEach((x) => line(x, String(++no)));
      if (T != null) { line(mkTot(grp, T), '', true); tb.lastChild.classList.add('op-subtot'); } });
    line(mkTot(d, 'GRAND TOTAL (' + d.length + ' store)'), 'Σ', true);
    el.append(t);
  });

  // ---------- daily review
  dash.draw('pvdsub', (el) => { const r = sdRows(); if (!r) { el.textContent = '—'; return; }
    const ds = [...new Set(r.map((x) => x.date))].sort(); el.textContent = 'value juta (AR%) · data harian per store: ' + fmtDays(ds) + ' · angka 0 ditandai merah'; });
  dash.draw('pvdaily', (el) => {
    const r = sdRows(), s = OP.rows('stores'); if (!r || !s) return OP.wait(el, 'storedaily');
    const sx = SDX[pvOp()]; const stores = s.filter((x) => x.operator === 'SEMUA' && inScope(x));
    const ds = [...new Set(r.map((x) => x.date))].sort(); el.replaceChildren();
    if (!ds.length || !stores.length) { el.append(OP.el('p', 'bv-empty', 'Belum ada data harian per store.')); return; }
    const m = new Map(); r.forEach((x) => m.set(x.code + '|' + x.date, x));
    const cell = (code, d) => { const x = m.get(code + '|' + d); return x ? { rev: x['rev_' + sx] || 0, qty: x['qty_' + sx] || 0, dev: x.dev || 0 } : { rev: 0, qty: 0, dev: 0 }; };
    const rows = stores.map((x) => { const c = ds.map((d) => cell(x.code, d)); return { code: x.code, store: x.store, territory: x.territory, c, total: d3.sum(c, (y) => y.rev), q: d3.sum(c, (y) => y.qty), dv: d3.sum(c, (y) => y.dev) }; });
    const key = st.dsort; rows.sort((a, b) => cmp(key === 'store' ? a.store : key === 'total' ? a.total : a.c[ds.indexOf(key)]?.rev, key === 'store' ? b.store : key === 'total' ? b.total : b.c[ds.indexOf(key)]?.rev, st.ddir) || a.store.localeCompare(b.store));
    const t = OP.el('table', 'bv-tbl op-pvt op-pvd'); t.setAttribute('data-source', 'storedaily'); t.setAttribute('data-row-key', 'code');
    const th = t.createTHead(); const w = th.insertRow(); const h = th.insertRow(); const rd = () => dash.draw('pvdaily');
    const c0 = OP.el('th', 'l', ''); w.append(c0);
    const wk = ds.map(isoWeek); const firsts = new Set();
    wk.forEach((n, k) => { if (k === 0 || wk[k - 1] !== n) { let span = 1; while (wk[k + span] === n) span++; const c = OP.el('th', 'op-wkh' + (k ? ' op-wk' : ''), 'W' + n); c.colSpan = span; w.append(c); firsts.add(k); } });
    w.append(OP.el('th', 'op-wk', ''));
    h.append(sortTh('Store', 'store', 'l', st, 'dsort', 'ddir', rd));
    ds.forEach((d, k) => { const c = sortTh(String(+d.slice(8)), d, firsts.has(k) && k ? 'op-wk' : '', st, 'dsort', 'ddir', rd); c.title = OP.dshort(d); h.append(c); });
    h.append(sortTh('Total', 'total', 'op-wk', st, 'dsort', 'ddir', rd));
    const tb = t.createTBody();
    const put = (tr, v, q, dv, cls) => { const td = tr.insertCell(); td.className = ((cls || '') + (v ? '' : ' op-z')).trim(); td.append(OP.el('b', null, jt(v)), OP.el('small', null, ' (' + arTxt(q, dv) + ')')); return td; };
    const totLine = (list, label, cls) => { const tr = tb.insertRow(); tr.className = cls; const nm = tr.insertCell(); nm.className = 'l'; nm.append(OP.el('b', null, label));
      ds.forEach((d, k) => put(tr, d3.sum(list, (x) => x.c[k].rev), d3.sum(list, (x) => x.c[k].qty), d3.sum(list, (x) => x.c[k].dev), firsts.has(k) && k ? 'op-wk' : ''));
      put(tr, d3.sum(list, (x) => x.total), d3.sum(list, (x) => x.q), d3.sum(list, (x) => x.dv), 'op-wk op-pvsum'); };
    const grpd = P().region === 'SEMUA' && !pvTsh() && OP.byTerr;
    (grpd ? OP.byTerr(rows, (x) => x.territory) : [[null, rows]]).forEach(([T, grp]) => {
      grp.forEach((x) => { const tr = tb.insertRow(); tr.setAttribute('data-key', x.code);
        const nm = tr.insertCell(); nm.className = 'l'; const sn = OP.el('span', 'bv-store', x.store); sn.title = x.store; nm.append(sn, OP.el('span', 'bv-tag', x.code));
        x.c.forEach((y, k) => put(tr, y.rev, y.qty, y.dev, firsts.has(k) && k ? 'op-wk' : ''));
        put(tr, x.total, x.q, x.dv, 'op-wk op-pvsum'); });
      if (T != null) totLine(grp, T, 'op-pvtot op-subtot'); });
    totLine(rows, 'GRAND TOTAL (' + rows.length + ' store)', 'op-pvtot');
    el.append(t);
  });

  // ---------- SKU ranking
  dash.draw('pvtensub', (el) => { const r = sdRows(); if (!r) { el.textContent = '—'; return; } const ds = [...new Set(r.map((x) => x.date))].sort(); el.textContent = 'unit & value tenor, data ' + fmtDays(ds); });
  dash.draw('pvsku', (el) => {
    const sk = skuRows(), s = OP.rows('stores'); if (!sk || !s) return OP.wait(el, 'storesku');
    const codes = new Set(s.filter((x) => x.operator === 'SEMUA' && inScope(x)).map((x) => x.code)); const op = pvOp();
    const g = new Map(); sk.forEach((x) => { if (!codes.has(x.code) || !OPS.includes(x.operator) || (op !== 'SEMUA' && x.operator !== op)) return; const k = x.operator + '|' + x.article_code;
      let y = g.get(k); if (!y) { y = { provider: SHORT[x.operator], sku: x.sku, code: x.article_code, tenor: x.tenor, qty: 0, rev: 0 }; g.set(k, y); } y.qty += x.qty || 0; y.rev += x.rev || 0; });
    const d = [...g.values()]; const tq = d3.sum(d, (x) => x.qty); d.forEach((x) => { x.share = tq ? x.qty / tq : null; });
    el.replaceChildren(); if (!d.length) { el.append(OP.el('p', 'bv-empty', 'Belum ada SKU terjual.')); return; }
    d.sort((a, b) => cmp(a[st.ksort], b[st.ksort], st.kdir) || b.qty - a.qty);
    const t = OP.el('table', 'bv-tbl op-pvt'); t.setAttribute('data-source', 'storesku'); const rd = () => dash.draw('pvsku');
    const hr = t.createTHead().insertRow(); hr.append(OP.el('th', null, '#'));
    [['Provider', 'provider', 'l'], ['SKU / deskripsi', 'sku', 'l'], ['Tenor', 'tenor', ''], ['Unit', 'qty'], ['Value', 'rev'], ['Kontribusi unit', 'share']].forEach(([l, k, c]) => hr.append(sortTh(l, k, c, st, 'ksort', 'kdir', rd)));
    const tb = t.createTBody();
    d.slice(0, 25).forEach((x, k) => { const tr = tb.insertRow(); const add = (v, c) => { const td = tr.insertCell(); if (c) td.className = c; if (v instanceof Node) td.append(v); else td.textContent = v; return td; };
      add(String(k + 1), 'mute'); add(OP.el('b', null, x.provider), 'l'); const nm = OP.el('div'); nm.append(OP.el('span', 'bv-store', x.sku), OP.el('span', 'bv-tag', x.code)); add(nm, 'l');
      add(OP.el('span', 'bv-chip mute', x.tenor.replace(' Bulan', 'M').replace('Lainnya', 'lain'))); add(OP.el('b', null, OP.num(x.qty))); add(OP.rp(x.rev)); add(OP.pct(x.share)); });
    el.append(t);
    if (d.length > 25) el.append(OP.el('p', 'bv-empty', d.length - 25 + ' SKU lain tidak ditampilkan.'));
  });
})();
