(function () {
  const X = window.FX, F = window.FF;
  const isNum = (v) => v !== null && v !== undefined && v !== '' && isFinite(v);
  const nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
  const CB = '#d9480f', CP = '#f6a04d';
  const K = ['bule', 'potensi', 'lokal'];

  dash.calc('custsite', {
    inputs: ['cust', 'sites', 'period'],
    title: 'Tipe customer per store',
    description: 'Per store: nilai dan jumlah nota customer bule (nama pemegang kartu berkarakter barat), potensi bule (kartu kredit REGULAR OFF US / DEBIT OTHER tanpa nama Indonesia), dan lokal. MTD, bulan lalu periode sama, dan tanggal review. Ikut filter territory / LOB / TSH / BU.',
    fn: (cust, sites, period) => {
      const P = period[0]; if (!P) return [];
      const p = X.P(), S = new Map(sites.map((s) => [s.site, s])), G = new Map();
      const z = () => ({ s_bule: 0, s_potensi: 0, s_lokal: 0, n_bule: 0, n_potensi: 0, n_lokal: 0 });
      const add = (o, r) => { for (const k of K) { o['s_' + k] += +r['s_' + k] || 0; o['n_' + k] += +r['n_' + k] || 0; } };
      for (const r of cust) {
        const s = S.get(r.site); if (!s) continue;
        if (p.terr && s.territory !== p.terr) continue; if (p.lob && s.lob !== p.lob) continue; if (p.tsh && s.tsh !== p.tsh) continue;
        const bu = X.bu(s.bu); if (p.bu && bu !== p.bu) continue;
        if (!G.has(r.site)) G.set(r.site, { site: r.site, name: s.name, tsh: s.tsh, territory: s.territory, bu, m: z(), lm: z(), dd: z(), w1: z(), w2: z() });
        const g = G.get(r.site), d = r.date;
        if (d >= P.w1Start && d <= P.w1End) add(g.w1, r);
        if (d >= P.w2Start && d <= P.w2End) add(g.w2, r);
        if (d >= P.mStart && d <= P.cut) add(g.m, r);
        if (P.lmOk && d >= P.pmStart && d <= P.pmEndSame) add(g.lm, r);
        if (d === P.cut) add(g.dd, r);
      }
      const out = [];
      for (const g of G.values()) {
        const m = g.m, lm = g.lm, dd = g.dd;
        const tot = m.s_bule + m.s_potensi + m.s_lokal, ltot = lm.s_bule + lm.s_potensi + lm.s_lokal, dtot = dd.s_bule + dd.s_potensi + dd.s_lokal;
        if (!tot && !ltot) continue;
        const asing = m.s_bule + m.s_potensi, lasing = lm.s_bule + lm.s_potensi;
        const row = { site: g.site, name: g.name, tsh: g.tsh, territory: g.territory, bu: g.bu, tot, asing, pct: X.div(asing, tot), pct_bule: X.div(m.s_bule, tot),
          n_tot: m.n_bule + m.n_potensi + m.n_lokal, n_asing: m.n_bule + m.n_potensi, ltot: P.lmOk ? ltot : null, lasing: P.lmOk ? lasing : null, pct_lm: P.lmOk ? X.div(lasing, ltot) : null,
          dtot, dasing: dd.s_bule + dd.s_potensi, dpct: X.div(dd.s_bule + dd.s_potensi, dtot) };
        for (const k of K) { row['s_' + k] = m['s_' + k]; row['n_' + k] = m['n_' + k]; }
        row.pct_chg = isNum(row.pct) && isNum(row.pct_lm) ? row.pct - row.pct_lm : null;
        row.asing_mom = P.lmOk ? X.chg(asing, lasing) : null;
        row.ticket_asing = X.div(asing, row.n_asing);
        row.w1_asing = (g.w1.s_bule + g.w1.s_potensi) * (P.w1f || 1); row.w2_asing = g.w2.s_bule + g.w2.s_potensi;
        row.asing_wow = X.chg(row.w1_asing, row.w2_asing);
        out.push(row);
      }
      return out.sort((a, b) => b.asing - a.asing);
    }
  });

  dash.calc('custday', {
    inputs: ['cust', 'sites', 'period'],
    title: 'Tipe customer per hari',
    description: 'Per tanggal di bulan review: nilai customer bule, potensi bule dan lokal, serta porsi customer asing tanggal yang sama bulan lalu. Ikut filter.',
    fn: (cust, sites, period) => {
      const P = period[0]; if (!P) return [];
      const p = X.P(), S = new Map(sites.map((s) => [s.site, s])), M = new Map(), L = new Map();
      for (const r of cust) {
        const s = S.get(r.site); if (!s) continue;
        if (p.terr && s.territory !== p.terr) continue; if (p.lob && s.lob !== p.lob) continue; if (p.tsh && s.tsh !== p.tsh) continue;
        if (p.bu && X.bu(s.bu) !== p.bu) continue;
        const b = +r.s_bule || 0, pt = +r.s_potensi || 0, l = +r.s_lokal || 0;
        if (r.date >= P.mStart && r.date <= P.cut) { const o = M.get(r.date) || { b: 0, p: 0, l: 0 }; o.b += b; o.p += pt; o.l += l; M.set(r.date, o); }
        if (P.lmOk && r.date >= P.pmStart && r.date <= P.pmEnd) { const k = +r.date.slice(8, 10); const o = L.get(k) || { a: 0, t: 0 }; o.a += b + pt; o.t += b + pt + l; L.set(k, o); }
      }
      const out = [];
      for (let d = P.mStart; d <= P.cut; d = X.add(d, 1)) {
        const o = M.get(d) || { b: 0, p: 0, l: 0 }, t = o.b + o.p + o.l, lo = L.get(+d.slice(8, 10));
        out.push({ date: d, label: X.dlabel(d), is_cut: d === P.cut, s_bule: o.b, s_potensi: o.p, s_lokal: o.l, tot: t, pct: X.div(o.b + o.p, t), pct_lm: lo ? X.div(lo.a, lo.t) : null });
      }
      return out;
    }
  });

  const DEF = { cust: { k: 'asing', dir: -1, q: '', tsh: '', group: false }, custtsh: { k: 'asing', dir: -1 } };
  window.FSORT = window.FSORT || {};
  for (const k in DEF) window.FSORT[k] = Object.assign({}, DEF[k], window.FSORT[k] || {});
  if (window.FREDRAW) window.FREDRAW.cust = ['custtable', 'tshexpand'];

  const td = (txt, cls) => { const c = document.createElement('td'); c.textContent = txt; if (cls) c.className = cls; return c; };
  const pp = (v) => (!isNum(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf1.format(Math.abs(v) * 100) + ' pp');
  const tone = (v) => (!isNum(v) ? 'mute' : v > 0.00005 ? 'ok' : v < -0.00005 ? 'bad' : 'mute');
  const status = (tb, st, cols) => {
    if (st === 'ok') return false;
    const tr = document.createElement('tr'); const c = td(st === 'loading' ? 'Memuat…' : st === 'error' ? 'Data gagal dimuat.' : 'Belum ada data.', 'l mute'); c.colSpan = cols; tr.appendChild(c); tb.replaceChildren(tr); return true;
  };
  const sortRows = (rows, st) => rows.slice().sort((a, b) => {
    const va = a[st.k], vb = b[st.k];
    if (typeof va === 'string' || typeof vb === 'string') return String(va || '').localeCompare(String(vb || '')) * st.dir;
    return ((isNum(va) ? va : -Infinity) - (isNum(vb) ? vb : -Infinity)) * st.dir || 0;
  });
  const SUMF = ['tot', 'asing', 's_bule', 's_potensi', 's_lokal', 'n_bule', 'n_potensi', 'n_lokal', 'n_tot', 'n_asing', 'ltot', 'lasing', 'dtot', 'dasing', 'w1_asing', 'w2_asing'];
  const agg = (rows, extra) => {
    const o = Object.assign({}, extra);
    for (const f of SUMF) o[f] = rows.reduce((a, r) => a + (isNum(r[f]) ? r[f] : 0), 0);
    o.pct = X.div(o.asing, o.tot); o.pct_bule = X.div(o.s_bule, o.tot); o.pct_lm = rows.some((r) => r.pct_lm !== null) ? X.div(o.lasing, o.ltot) : null;
    o.pct_chg = isNum(o.pct) && isNum(o.pct_lm) ? o.pct - o.pct_lm : null; o.asing_mom = o.ltot ? X.chg(o.asing, o.lasing) : null;
    o.dpct = X.div(o.dasing, o.dtot); o.ticket_asing = X.div(o.asing, o.n_asing); o.asing_wow = X.chg(o.w1_asing, o.w2_asing); o.n_store = rows.length; o.n_store_asing = rows.filter((r) => r.asing > 0).length;
    return o;
  };
  const mixCell = (r) => {
    const c = td('', 'mixc'); const bar = document.createElement('span'); bar.className = 'fx-mix';
    for (const [k, col] of [['s_bule', CB], ['s_potensi', CP]]) { const i = document.createElement('i'); i.style.width = Math.min(100, (X.div(r[k], r.tot) || 0) * 100 * 2) + '%'; i.style.background = col; bar.appendChild(i); }
    const t = document.createElement('b'); t.textContent = F.pct(r.pct); c.append(bar, t); return c;
  };
  const rowCells = (tr, r) => {
    tr.append(td(F.jt(r.tot)), td(F.jt1(r.asing), 'b'), td(F.jt1(r.lasing)), td(F.spct(r.asing_mom), tone(r.asing_mom)), mixCell(r), td(F.pct(r.pct_lm)), td(pp(r.pct_chg), tone(r.pct_chg)), td(F.jt1(r.w2_asing)), td(F.jt1(r.w1_asing), 'b'), td(F.spct(r.asing_wow), tone(r.asing_wow)), td(F.int(r.n_asing)), td(F.jt1(r.ticket_asing)), td(F.jt(r.s_lokal), 'mute'));
  };

  dash.draw('custkpi', (el) => {
    const d = dash.data('custsite'); if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok') { el.textContent = '—'; return; }
    const o = agg(d.data, {}); const f = el.dataset.field, fmt = F[el.dataset.fmt] || F.text, v = o[f];
    el.textContent = f === 'pct_chg' ? pp(v) : fmt(v);
    if (el.dataset.tone) { el.classList.remove('ok', 'bad', 'mute'); el.classList.add(tone(v)); }
  });

  dash.draw('custday', (el) => {
    const d = dash.data('custday'); if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok' || !d.data.length) { const p = document.createElement('div'); p.className = 'fx-empty'; p.textContent = d.status === 'loading' ? '' : 'Belum ada data.'; el.replaceChildren(p); return; }
    const rows = d.data.filter((r) => r.tot > 0), W = Math.max(280, el.clientWidth), H = 290, m = { t: 14, r: 12, b: 30, l: 40 };
    const x = d3.scaleBand().domain(rows.map((r) => r.date)).range([m.l, W - m.r]).padding(0.14);
    const y = d3.scaleLinear().domain([0, 1]).range([H - m.b, m.t]);
    const svg = d3.create('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Kontribusi sales customer bule, potensi bule dan lokal per hari (100%)');
    svg.append('g').attr('class', 'fx-grid').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat((v) => nf0.format(v * 100) + '%')).call((g) => g.select('.domain').remove());
    const step = Math.ceil(rows.length / Math.max(4, Math.floor((W - m.l - m.r) / 34)));
    svg.append('g').attr('class', 'fx-axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(rows.map((r) => r.date).filter((_, i) => i % step === 0)).tickFormat((s) => +s.slice(8, 10)).tickSizeOuter(0));
    const sh = (r, k) => (r.tot ? r[k] / r.tot : 0);
    const col = svg.append('g').selectAll('g').data(rows).join('g').attr('class', (r) => 'fx-col' + (r.is_cut ? ' cut' : '')).style('cursor', 'pointer');
    col.append('rect').attr('class', 'fx-cust-lok').attr('x', (r) => x(r.date)).attr('width', x.bandwidth()).attr('y', m.t).attr('height', (r) => y(sh(r, 's_bule') + sh(r, 's_potensi')) - m.t);
    col.append('rect').attr('x', (r) => x(r.date)).attr('width', x.bandwidth()).attr('y', (r) => y(sh(r, 's_bule') + sh(r, 's_potensi'))).attr('height', (r) => y(0) - y(sh(r, 's_potensi'))).style('fill', CP);
    col.append('rect').attr('x', (r) => x(r.date)).attr('width', x.bandwidth()).attr('y', (r) => y(sh(r, 's_bule'))).attr('height', (r) => y(0) - y(sh(r, 's_bule'))).style('fill', CB);
    const cx = (r) => x(r.date) + x.bandwidth() / 2;
    if (rows.some((r) => r.pct_lm !== null)) {
      svg.append('path').datum(rows).attr('class', 'fx-ar-lm').attr('d', d3.line().defined((r) => r.pct_lm !== null).x(cx).y((r) => y(r.pct_lm)));
    }
    if (x.bandwidth() >= 16) {
      col.append('text').attr('class', 'fx-cust-pct').attr('x', cx).attr('y', (r) => y(r.pct || 0) - 4).attr('text-anchor', 'middle').text((r) => nf0.format((r.pct || 0) * 100));
      col.append('text').attr('class', 'fx-cust-lokt').attr('x', cx).attr('y', m.t + 11).attr('text-anchor', 'middle').text((r) => nf0.format((1 - (r.pct || 0)) * 100));
    }
    el.replaceChildren(svg.node());
    let t = el.querySelector(':scope > .fx-tip'); if (!t) { t = document.createElement('div'); t.className = 'fx-tip'; t.hidden = true; el.appendChild(t); }
    const line = (k, v) => { const r = document.createElement('div'); r.className = 'r'; const a = document.createElement('span'); a.className = 'k'; a.textContent = k; const b = document.createElement('span'); b.textContent = v; r.append(a, b); return r; };
    col.on('mousemove', (ev, r) => {
      const b = document.createElement('b'); b.textContent = r.label;
      t.replaceChildren(b, line('Lokal', F.rp(r.s_lokal) + ' · ' + F.pct(sh(r, 's_lokal'))), line('Bule (nama)', F.rp(r.s_bule) + ' · ' + F.pct(sh(r, 's_bule'))), line('Potensi bule (kartu intl)', F.rp(r.s_potensi) + ' · ' + F.pct(sh(r, 's_potensi'))), line('Total asing', F.pct(r.pct)), line('Asing tgl sama bln lalu', F.pct(r.pct_lm)), line('Sales hari itu', F.rp(r.tot)));
      t.hidden = false; const bb = el.getBoundingClientRect(); let px = ev.clientX - bb.left + 12; if (px + t.offsetWidth > bb.width) px = Math.max(0, ev.clientX - bb.left - t.offsetWidth - 12);
      t.style.left = px + 'px'; t.style.top = Math.max(0, ev.clientY - bb.top - t.offsetHeight - 10) + 'px';
    }).on('mouseleave', () => { t.hidden = true; });
  });

  dash.draw('custtsh', (tb) => {
    const d = dash.data('custsite'); if (status(tb, d.status, 14)) return;
    const st = window.FSORT.custtsh, out = [];
    const T = d3.group(d.data, (r) => r.territory);
    for (const terr of [...T.keys()].sort()) {
      const rowsT = sortRows([...d3.group(T.get(terr), (r) => r.tsh)].map(([tsh, g]) => agg(g, { tsh, name: tsh })), st);
      for (const r of rowsT) { const tr = document.createElement('tr'); tr.dataset.key = r.tsh; tr.append(td(r.tsh, 'l'), td(r.n_store_asing + '/' + r.n_store)); rowCells(tr, r); out.push(tr); }
      const s = agg(T.get(terr), {}); const tr = document.createElement('tr'); tr.className = 'sub terrtot'; tr.append(td(terr, 'l'), td(s.n_store_asing + '/' + s.n_store)); rowCells(tr, s); out.push(tr);
    }
    if (d.data.length) { const o = agg(d.data, {}); const tr = document.createElement('tr'); tr.className = 'tot'; tr.append(td('Total', 'l'), td(o.n_store_asing + '/' + o.n_store)); rowCells(tr, o); out.push(tr); }
    tb.replaceChildren(...out);
  });

  const pick = (all, st) => all.filter((r) => (!st.q || (r.name + ' ' + r.site + ' ' + r.tsh).toLowerCase().includes(st.q.toLowerCase())) && (!st.tsh || r.tsh === st.tsh));
  const nameCell = (r, sub) => { const c = td('', 'l'); const s = document.createElement('span'); s.className = 'fx-store'; s.textContent = r.name; c.appendChild(s); if (sub) { const t = document.createElement('span'); t.className = 'fx-tag'; t.textContent = sub; c.appendChild(t); } return c; };
  dash.draw('custtable', (tb) => {
    const d = dash.data('custsite'); if (status(tb, d.status, 13)) return;
    const st = window.FSORT.cust, rows = pick(d.data, st), out = [];
    const mk = (r, isT) => { const tr = document.createElement('tr'); if (!isT) tr.dataset.key = r.site; tr.appendChild(nameCell(r, isT ? null : r.site + ' · ' + r.tsh)); rowCells(tr, r); return tr; };
    if (!st.group && X.tshTree) { X.tshTree(tb, { st, rows, row: mk, agg, sort: sortRows, draw: 'custtable', cols: 14 }); return; }
    if (st.flatgrp) {
      const G = d3.group(rows, (r) => r.tsh);
      for (const t of [...G.keys()].sort((a, b) => a.localeCompare(b))) {
        const g = G.get(t); const h = document.createElement('tr'); h.className = 'grp'; const c = td('TSH ' + t + ' · ' + g.length + ' store', 'l'); c.colSpan = 14; h.appendChild(c); out.push(h);
        for (const r of sortRows(g, st)) out.push(mk(r, false));
        const s = mk(agg(g, { name: 'Subtotal ' + t }), true); s.className = 'sub'; out.push(s);
      }
    } else X.terrFlat(out, rows, st, mk, agg, sortRows, 14);
    if (rows.length) { const t = mk(agg(rows, { name: 'Grand total (' + rows.length + ' store)' }), true); t.className = 'tot'; out.push(t); }
    tb.replaceChildren(...out);
  });
})();