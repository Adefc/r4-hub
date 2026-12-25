(function () {
  const X = window.FX, F = window.FF, T = X.CNPT;
  const isNum = (v) => v !== null && v !== undefined && v !== '' && isFinite(v);
  const nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
  const CC = '#0ea5e9';

  const DEF = { cnp: { k: 'cnp_gap', dir: -1, q: '', tsh: '', group: false, status: '' }, cnptsh: { k: 'sob', dir: -1 } };
  window.FSORT = window.FSORT || {};
  for (const k in DEF) window.FSORT[k] = Object.assign({}, DEF[k], window.FSORT[k] || {});
  if (window.FREDRAW) window.FREDRAW.cnp = ['cnptable', 'cnpcount', 'tshexpand'];

  const td = (txt, cls) => { const c = document.createElement('td'); c.textContent = txt; if (cls) c.className = cls; return c; };
  const pp = (v) => (!isNum(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf1.format(Math.abs(v) * 100) + ' pp');
  const sobCell = (v, strong) => td(F.pct(v), (strong ? 'b ' : '') + (!isNum(v) ? 'mute' : v >= T ? 'sob-ok' : 'sob-bad'));
  const toneCls = (v) => (!isNum(v) ? 'mute' : v > 0.0001 ? 'ok' : v < -0.0001 ? 'bad' : 'mute');
  const status = (tb, st, cols) => {
    if (st === 'ok') return false;
    const tr = document.createElement('tr'); const c = td(st === 'loading' ? 'Memuat…' : st === 'error' ? 'Data gagal dimuat.' : 'Belum ada data.', 'l mute'); c.colSpan = cols; tr.appendChild(c); tb.replaceChildren(tr); return true;
  };
  const sortRows = (rows, st) => rows.slice().sort((a, b) => {
    const va = a[st.k], vb = b[st.k];
    if (typeof va === 'string' || typeof vb === 'string') return String(va || '').localeCompare(String(vb || '')) * st.dir;
    return ((isNum(va) ? va : -Infinity) - (isNum(vb) ? vb : -Infinity)) * st.dir || 0;
  });
  const SUMF = ['sales', 'cnp', 'cnp_q', 'cnp_lm', 'sales_lm', 'cnp_target', 'cnp_gap', 'sob_ok', 'has_sales', 'cnp_w1', 'cnp_w2', 'sales_w1', 'sales_w2', 'day_cnp', 'day_sales'];
  const agg = (rows, extra) => {
    const o = Object.assign({}, extra);
    for (const f of SUMF) o[f] = rows.reduce((a, r) => a + (isNum(r[f]) ? r[f] : 0), 0);
    o.sob = X.div(o.cnp, o.sales); o.sob_lm = rows.some((r) => r.sob_lm !== null) ? X.div(o.cnp_lm, o.sales_lm) : null;
    o.sob_chg = isNum(o.sob) && isNum(o.sob_lm) ? o.sob - o.sob_lm : null;
    o.sob_w1 = X.div(o.cnp_w1, o.sales_w1); o.sob_w2 = X.div(o.cnp_w2, o.sales_w2); o.day_sob = X.div(o.day_cnp, o.day_sales);
    o.ok_rate = X.div(o.sob_ok, o.has_sales);
    return o;
  };
  const pick = (all, st) => all.filter((r) => r.has_sales && (!st.q || (r.name + ' ' + r.site + ' ' + r.tsh).toLowerCase().includes(st.q.toLowerCase())) && (!st.tsh || r.tsh === st.tsh) && (!st.status || (st.status === 'ok' ? r.sob_ok : !r.sob_ok)));

  dash.draw('cnpgauge', (el) => {
    const d = dash.data('kpi');
    if (d.status !== 'ok' || !d.data.length) { el.replaceChildren(); return; }
    const v = d.data[0].sob || 0, max = Math.max(T * 2, v * 1.15);
    const bar = document.createElement('div'); bar.className = 'fx-gauge';
    const fill = document.createElement('i'); fill.style.width = Math.min(100, (v / max) * 100) + '%'; fill.style.background = v >= T ? 'var(--color-ok)' : '#e0457b';
    const mk = document.createElement('b'); mk.style.left = (T / max) * 100 + '%';
    const lab = document.createElement('span'); lab.style.left = (T / max) * 100 + '%'; lab.textContent = 'target ' + nf0.format(T * 100) + '%';
    bar.append(fill, mk, lab); el.replaceChildren(bar);
  });

  dash.draw('cnpstat', (el) => {
    const d = dash.data('kpi');
    if (d.status !== 'ok' || !d.data.length) { el.textContent = '—'; el.className = 'fx-st'; return; }
    const K = d.data[0];
    const ok = isNum(K.sob) && K.sob >= T;
    el.className = 'fx-st ' + (ok ? 'is-ok' : 'is-bad');
    el.textContent = ok ? 'Di atas target ' + nf0.format(T * 100) + '%' : 'Kurang ' + F.rp(K.cnp_gap) + ' untuk capai ' + nf0.format(T * 100) + '%';
  });

  dash.draw('cnpday', (el) => {
    const d = dash.data('byday');
    if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok' || !d.data.length) { const p = document.createElement('div'); p.className = 'fx-empty'; p.textContent = d.status === 'loading' ? '' : 'Belum ada data.'; el.replaceChildren(p); return; }
    let cs = 0, cc = 0;
    const rows = d.data.map((r) => { cs += r.sales; cc += r.p_onl; return Object.assign({}, r, { sob: X.div(r.p_onl, r.sales), cum: X.div(cc, cs) }); });
    const W = Math.max(280, el.clientWidth), H = 250, m = { t: 14, r: 46, b: 30, l: 46 };
    const x = d3.scaleBand().domain(rows.map((r) => r.date)).range([m.l, W - m.r]).padding(0.2);
    const y = d3.scaleLinear().domain([0, (d3.max(rows, (r) => r.p_onl) || 1) * 1.12]).nice().range([H - m.b, m.t]);
    const pmax = Math.max(T * 2, (d3.max(rows, (r) => r.sob || 0) || 0) * 1.15);
    const y2 = d3.scaleLinear().domain([0, pmax]).range([H - m.b, m.t]);
    const svg = d3.create('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'CNP per hari dengan SOB% harian, SOB% kumulatif MTD dan garis target 3%');
    svg.append('g').attr('class', 'fx-grid').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat((v) => nf0.format(v / 1e6))).call((g) => g.select('.domain').remove());
    const step = Math.ceil(rows.length / Math.max(4, Math.floor((W - m.l - m.r) / 34)));
    svg.append('g').attr('class', 'fx-axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(rows.map((r) => r.date).filter((_, i) => i % step === 0)).tickFormat((s) => +s.slice(8, 10)).tickSizeOuter(0));
    svg.append('g').attr('class', 'fx-axis').attr('transform', `translate(${W - m.r},0)`).call(d3.axisRight(y2).ticks(4).tickFormat((v) => nf1.format(v * 100) + '%')).call((g) => g.select('.domain').remove());
    svg.append('rect').attr('x', m.l).attr('width', W - m.l - m.r).attr('y', y2(pmax)).attr('height', Math.max(0, y2(T) - y2(pmax))).attr('class', 'fx-okzone');
    const col = svg.append('g').selectAll('g').data(rows).join('g').attr('class', (r) => 'fx-col' + (r.is_cut ? ' cut' : '')).style('cursor', 'pointer');
    col.append('rect').attr('x', (r) => x(r.date)).attr('width', x.bandwidth()).attr('y', (r) => y(r.p_onl)).attr('height', (r) => y(0) - y(r.p_onl)).style('fill', CC).attr('opacity', (r) => (r.is_cut ? 1 : 0.75));
    svg.append('line').attr('class', 'fx-target').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y2(T)).attr('y2', y2(T));
    svg.append('text').attr('class', 'fx-target-t').attr('x', W - m.r - 4).attr('y', y2(T) - 5).attr('text-anchor', 'end').text('Target ' + nf0.format(T * 100) + '%');
    svg.append('path').datum(rows).attr('class', 'fx-line-cum').attr('d', d3.line().defined((r) => r.cum !== null).x((r) => x(r.date) + x.bandwidth() / 2).y((r) => y2(r.cum)));
    svg.append('g').selectAll('circle').data(rows.filter((r) => r.sob !== null)).join('circle').attr('r', 3).attr('cx', (r) => x(r.date) + x.bandwidth() / 2).attr('cy', (r) => y2(r.sob)).attr('class', (r) => 'fx-sobdot ' + (r.sob >= T ? 'is-ok' : 'is-bad'));
    el.replaceChildren(svg.node());
    let t = el.querySelector(':scope > .fx-tip'); if (!t) { t = document.createElement('div'); t.className = 'fx-tip'; t.hidden = true; el.appendChild(t); }
    const line = (k, v) => { const r = document.createElement('div'); r.className = 'r'; const a = document.createElement('span'); a.className = 'k'; a.textContent = k; const b = document.createElement('span'); b.textContent = v; r.append(a, b); return r; };
    col.on('mousemove', (ev, r) => {
      const b = document.createElement('b'); b.textContent = r.label;
      t.replaceChildren(b, line('CNP', F.rp(r.p_onl)), line('Sales', F.rp(r.sales)), line('SOB% hari', F.pct(r.sob)), line('SOB% MTD s/d hari ini', F.pct(r.cum)), line('Klik', 'review tanggal ini'));
      t.hidden = false; const bb = el.getBoundingClientRect(); let px = ev.clientX - bb.left + 12; if (px + t.offsetWidth > bb.width) px = Math.max(0, ev.clientX - bb.left - t.offsetWidth - 12);
      t.style.left = px + 'px'; t.style.top = Math.max(0, ev.clientY - bb.top - t.offsetHeight - 10) + 'px';
    }).on('mouseleave', () => { t.hidden = true; })
      .on('click', (ev, r) => { const P = dash.data('period').data[0]; dash.setParams({ cut: P && r.date === P.max ? null : r.date }); });
  });

  dash.draw('cnptsh', (tb) => {
    const d = dash.data('bysite');
    if (status(tb, d.status, 9)) return;
    const all = d.data.filter((r) => r.has_sales);
    const tshRow = (r) => {
      const tr = document.createElement('tr'); tr.dataset.key = r.tsh;
      tr.append(td(r.tsh, 'l'), td(F.int(r.sob_ok) + '/' + F.int(r.has_sales)), td(F.pct0(r.ok_rate), toneCls(r.ok_rate - 0.5)), td(F.jt(r.sales)), td(F.jt1(r.cnp), 'b'), sobCell(r.sob, true), td(F.jt1(r.cnp_gap), r.cnp_gap ? 'bad' : 'mute'), td(F.pct(r.sob_lm)), td(pp(r.sob_chg), toneCls(r.sob_chg)));
      return tr;
    };
    const totRow = (o, label, cls) => {
      const tr = document.createElement('tr'); tr.className = cls;
      tr.append(td(label, 'l'), td(F.int(o.sob_ok) + '/' + F.int(o.has_sales)), td(F.pct0(o.ok_rate)), td(F.jt(o.sales)), td(F.jt1(o.cnp)), sobCell(o.sob, true), td(F.jt1(o.cnp_gap)), td(F.pct(o.sob_lm)), td(pp(o.sob_chg), toneCls(o.sob_chg)));
      return tr;
    };
    const tshOf = (rs) => sortRows([...d3.group(rs, (r) => r.tsh)].map(([tsh, g]) => agg(g, { tsh, name: tsh })), window.FSORT.cnptsh);
    const out = [];
    const parts = X.terrSplit ? X.terrSplit(all) : null;
    if (parts) for (const [terr, g] of parts) {
      const rs = tshOf(g);
      for (const r of rs) out.push(tshRow(r));
      out.push(totRow(agg(g, {}), terr, 'sub terrtot'));
    } else for (const r of tshOf(all)) out.push(tshRow(r));
    if (all.length) out.push(totRow(agg(all, {}), parts ? 'Grand total' : 'Total', 'tot'));
    tb.replaceChildren(...out);
  });

  const nameCell = (r, sub) => { const c = td('', 'l'); const s = document.createElement('span'); s.className = 'fx-store'; s.textContent = r.name; c.appendChild(s); if (sub) { const t = document.createElement('span'); t.className = 'fx-tag'; t.textContent = sub; c.appendChild(t); } return c; };
  const badge = (ok) => { const c = td(''); const s = document.createElement('span'); s.className = 'fx-st ' + (ok ? 'is-ok' : 'is-bad'); s.textContent = ok ? '✓ Capai' : 'Belum'; c.appendChild(s); return c; };
  const rowOf = (r, isT) => {
    const tr = document.createElement('tr'); if (!isT) tr.dataset.key = r.site;
    tr.append(nameCell(r, isT ? (isNum(r.has_sales) ? F.int(r.sob_ok) + ' dari ' + F.int(r.has_sales) + ' store capai' : null) : r.site + ' · ' + r.tsh), td(F.jt(r.sales)), td(F.jt1(r.cnp), 'b'), td(F.int(r.cnp_q)), sobCell(r.sob, true), td(F.jt1(r.cnp_target)), td(F.jt1(r.cnp_gap), r.cnp_gap ? 'bad' : 'mute'));
    tr.appendChild(isT ? td(F.pct0(r.ok_rate)) : badge(r.sob_ok));
    tr.append(td(F.pct(r.sob_lm)), td(pp(r.sob_chg), toneCls(r.sob_chg)), sobCell(r.sob_w2), sobCell(r.sob_w1), td(F.jt1(r.day_cnp)), sobCell(r.day_sob));
    return tr;
  };
  dash.draw('cnptable', (tb) => {
    const d = dash.data('bysite');
    if (status(tb, d.status, 14)) return;
    const st = window.FSORT.cnp; const rows = pick(d.data, st); const out = [];
    if (!st.group && X.tshTree) { X.tshTree(tb, { st, rows, row: rowOf, agg, sort: sortRows, draw: 'cnptable', cols: 14 }); return; }
    if (st.flatgrp) {
      const G = d3.group(rows, (r) => r.tsh);
      for (const t of [...G.keys()].sort((a, b) => a.localeCompare(b))) {
        const g = G.get(t);
        const h = document.createElement('tr'); h.className = 'grp'; const c = td('TSH ' + t + ' · ' + g.length + ' store', 'l'); c.colSpan = 14; h.appendChild(c); out.push(h);
        for (const r of sortRows(g, st)) out.push(rowOf(r, false));
        const s = rowOf(agg(g, { name: 'Subtotal ' + t }), true); s.className = 'sub'; out.push(s);
      }
    } else X.terrFlat(out, rows, st, rowOf, agg, sortRows, 14);
    if (rows.length) { const t = rowOf(agg(rows, { name: 'Grand total (' + rows.length + ' store)' }), true); t.className = 'tot'; out.push(t); }
    else { const tr = document.createElement('tr'); const c = td('Tidak ada store yang cocok dengan filter.', 'l mute'); c.colSpan = 14; tr.appendChild(c); out.push(tr); }
    tb.replaceChildren(...out);
  });
  dash.draw('cnpcount', (el) => {
    const d = dash.data('bysite');
    if (d.status !== 'ok') { el.textContent = ''; return; }
    const st = window.FSORT.cnp; const rows = pick(d.data, st);
    const ok = rows.filter((r) => r.sob_ok).length;
    el.textContent = rows.length + ' store · ' + ok + ' capai · ' + (rows.length - ok) + ' belum';
  });

  dash.calc('wkcmp', {
    inputs: ['base', 'period'],
    title: 'Komparasi financing per minggu',
    description: 'Financing per financier dan per TSH untuk 5 minggu terakhir (Senin-Minggu) sampai tanggal review. Minggu berjalan diberi estimasi 7 hari dari run-rate (aktual / hari berjalan x 7).',
    fn: (base, period) => {
      const P = period[0]; if (!P) return [];
      const W0 = X.add(P.wStart, -28), G = new Map();
      const get = (dim, key, label, mon) => { const id = dim + '|' + key + '|' + mon; if (!G.has(id)) G.set(id, { dim, key, label, mon, fin: 0, trx: 0, sales: 0 }); return G.get(id); };
      for (const r of base) {
        if (r.date > P.cut || r.date < W0) continue;
        const mon = X.monday(r.date);
        for (const [k, l] of X.FIN) { const v = r['a_' + k], n = r['n_' + k]; if (!v && !n) continue; const o = get('fin', k, l, mon); o.fin += v; o.trx += n; o.sales += r.sales; }
        const t = get('fin', 'total', 'Total financing', mon); t.fin += r.a_fin; t.trx += r.n_fin; t.sales += r.sales;
        const s = get('tsh', r.tsh, r.tsh, mon); s.terr = r.territory; s.fin += r.a_fin; s.trx += r.n_fin; s.sales += r.sales;
      }
      const out = [];
      for (const o of G.values()) {
        const start = o.mon < P.min ? P.min : o.mon, end0 = X.add(o.mon, 6), end = end0 > P.cut ? P.cut : end0;
        const days = (X.D(end) - X.D(start)) / 864e5 + 1, cur = end === P.cut && days < 7, f = cur ? 7 / days : 1;
        out.push(Object.assign(o, { week: 'W' + X.isoWeek(o.mon), start, end, days, partial: days < 7, current: cur, est: o.fin * f, est_trx: o.trx * f, est_sales: o.sales * f, fin_pct: X.div(o.fin, o.sales) }));
      }
      return out.sort((a, b) => (a.mon < b.mon ? -1 : a.mon > b.mon ? 1 : 0));
    }
  });

  dash.draw('wkmatrix', (el) => {
    const d = dash.data('wkcmp');
    if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok' || !d.data.length) { const p = document.createElement('div'); p.className = 'fx-empty'; p.textContent = d.status === 'loading' ? 'Memuat…' : 'Belum ada data.'; el.replaceChildren(p); return; }
    const dim = el.dataset.dim, rows = d.data.filter((r) => r.dim === dim);
    const weeks = [...new Map(rows.map((r) => [r.mon, r])).values()].sort((a, b) => (a.mon < b.mon ? -1 : 1));
    const FCOL = (window.FCOL && window.FCOL.FC) || {};
    let keys;
    if (dim === 'fin') keys = X.FIN.map(([k, l]) => [k, l]).concat([['total', 'Total financing']]).filter(([k]) => rows.some((r) => r.key === k));
    else { const last = weeks[weeks.length - 1]; keys = [...new Set(rows.map((r) => r.key))].map((k) => [k, k]).sort((a, b) => { const va = rows.find((r) => r.key === a[0] && r.mon === last.mon), vb = rows.find((r) => r.key === b[0] && r.mon === last.mon); return (vb ? vb.est : 0) - (va ? va.est : 0); }); }
    const cell = (k, mon) => rows.find((r) => r.key === k && r.mon === mon);
    const mk = (tag, txt, cls) => { const e = document.createElement(tag); if (txt !== undefined) e.textContent = txt; if (cls) e.className = cls; return e; };
    const tbl = mk('table', undefined, 'fx-tbl fx-wk');
    const h1 = mk('tr', undefined, 'g'), h2 = mk('tr');
    const c0 = mk('th', dim === 'fin' ? 'Financier' : 'TSH', 'l'); c0.rowSpan = 2; h1.appendChild(c0);
    weeks.forEach((w, i) => {
      const cols = dim === 'fin' ? (w.current ? ['Aktual', 'Est. 7 hari', 'Qty est.', 'vs mg lalu'] : ['Value', 'Qty', 'vs mg lalu']) : (w.current ? ['Aktual', 'Est. 7 hari', 'FIN%', 'vs mg lalu'] : ['Value', 'FIN%', 'vs mg lalu']);
      const th = mk('th', w.week + (w.current ? ' (berjalan)' : w.partial ? ' *' : '') + ' · ' + (+w.start.slice(8)) + '/' + (+w.start.slice(5, 7)) + '–' + (+w.end.slice(8)) + '/' + (+w.end.slice(5, 7)), w.current ? 'c-tot' : ''); th.colSpan = cols.length; h1.appendChild(th);
      cols.forEach((c) => h2.appendChild(mk('th', c, i % 2 ? '' : 'wkb')));
    });
    const thead = mk('thead'); thead.append(h1, h2);
    const tb = mk('tbody');
    const nCol = 1 + weeks.reduce((a, w) => a + (w.current ? 4 : 3), 0);
    // satu baris: get(mon) -> { fin, est, est_trx, fin_pct } untuk minggu itu
    const addRow = (label, get, cls, isFin, k) => {
      const tr = mk('tr', undefined, cls || '');
      const td0 = mk('td', '', 'l');
      if (isFin) { const i = mk('i', undefined, 'fx-dot'); i.style.background = FCOL[k] || 'transparent'; td0.append(i, document.createTextNode(label)); } else { const s = mk('span', label, 'fx-store'); td0.appendChild(s); }
      tr.appendChild(td0);
      let prev = null;
      weeks.forEach((w, i) => {
        const r = get(w.mon), b = i % 2 ? '' : 'wkb ';
        const val = r ? r.est : 0, chg = prev ? X.div(val - prev, prev) : null;
        if (w.current) tr.appendChild(mk('td', F.jt(r ? r.fin : 0), b + 'mute'));
        tr.appendChild(mk('td', F.jt(val), b + 'b'));
        tr.appendChild(mk('td', isFin ? F.int(r ? r.est_trx : 0) : F.pct(r ? r.fin_pct : null), b));
        tr.appendChild(mk('td', i ? F.spct(chg) : '—', b + toneCls(chg)));
        prev = w.partial && !w.current ? null : val;
      });
      tb.appendChild(tr); return tr;
    };
    // subtotal = jumlah value / est / sales TSH-nya, FIN% = financing ÷ sales (bukan rata-rata %)
    const sumOf = (ks) => (mon) => {
      const rs = rows.filter((r) => r.mon === mon && ks.has(r.key)); if (!rs.length) return null;
      const o = { fin: 0, est: 0, est_trx: 0, sales: 0 }; for (const r of rs) { o.fin += r.fin; o.est += r.est; o.est_trx += r.est_trx; o.sales += r.sales; }
      o.fin_pct = X.div(o.fin, o.sales); return o;
    };
    const parts = dim === 'tsh' ? [...d3.group(rows, (r) => r.terr || '—')].sort((a, b) => String(a[0]).localeCompare(String(b[0]))) : [];
    if (parts.length > 1) {
      for (const [terr, g] of parts) {
        const ks = new Set(g.map((r) => r.key)), kk = keys.filter(([k]) => ks.has(k));
        kk.forEach(([k, l]) => addRow(l, (mon) => cell(k, mon), '', false, k));
        addRow(terr, sumOf(ks), 'sub terrtot', false);
      }
      addRow('Grand total (' + parts.length + ' territory · ' + keys.length + ' TSH)', sumOf(new Set(keys.map(([k]) => k))), 'tot', false);
    } else keys.forEach(([k, l]) => addRow(l, (mon) => cell(k, mon), k === 'total' ? 'tot' : '', dim === 'fin', k));
    tbl.append(thead, tb);
    el.replaceChildren(tbl);
  });

  dash.draw('wklab', (el) => {
    const p = dash.data('period'); const P = p.status === 'ok' && p.data.length ? p.data[0] : null;
    el.textContent = P ? (P[el.dataset.w] || '—') : (el.dataset.w === 'w2' ? 'Mg lalu' : 'Mg ini');
  });

  document.querySelectorAll('select[data-cnpst]').forEach((sel) => sel.addEventListener('change', () => {
    window.FSORT.cnp.status = sel.value; dash.draw('cnptable'); dash.draw('cnpcount');
  }));
})();
