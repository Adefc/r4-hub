(function () {
  const X = window.FX, F = window.FF;
  const isNum = (v) => v !== null && v !== undefined && v !== '' && isFinite(v);
  const nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
  const CT = '#0f9d8a';
  const BANDS = [['b1', '< 1 jt'], ['b2', '1–3 jt'], ['b3', '3–6 jt'], ['b4', '6–10 jt'], ['b5', '≥ 10 jt']];
  const keep = (s, p) => s && (!p.terr || s.territory === p.terr) && (!p.lob || s.lob === p.lob) && (!p.tsh || s.tsh === p.tsh) && (!p.bu || X.bu(s.bu) === p.bu);
  const FLD = ['ti_q', 'ti_v', 'ti_nota', 'ti_sales', 'dev_q', 'b1', 'b2', 'b3', 'b4', 'b5'];

  dash.calc('tisite', {
    inputs: ['ti', 'sites', 'period'],
    title: 'Trade-in per store',
    description: 'Per store: unit trade-in, nilai trade-in, unit HP terjual dan AR% trade-in (unit trade-in / unit HP terjual, HP saja tanpa tablet). MTD, bulan lalu periode sama, minggu berjalan (estimasi 7 hari) vs minggu lalu, tanggal review, serta total sejak 1 Oktober dan tanggal trade-in terakhir. Ikut filter.',
    fn: (ti, sites, period) => {
      const P = period[0]; if (!P) return [];
      const p = X.P(), S = new Map(sites.map((s) => [s.site, s])), G = new Map();
      const z = () => { const o = {}; for (const f of FLD) o[f] = 0; return o; };
      const add = (o, r) => { for (const f of FLD) o[f] += +r[f] || 0; };
      for (const r of ti) {
        const s = S.get(r.site); if (!keep(s, p)) continue;
        if (!G.has(r.site)) G.set(r.site, { site: r.site, name: s.name, tsh: s.tsh, territory: s.territory, m: z(), lm: z(), dd: z(), w1: z(), w2: z(), all_q: 0, all_dev: 0, last: '' });
        const g = G.get(r.site), d = r.date;
        if (d >= P.mStart && d <= P.cut) add(g.m, r);
        if (P.lmOk && d >= P.pmStart && d <= P.pmEndSame) add(g.lm, r);
        if (d <= P.cut) { g.all_q += +r.ti_q || 0; g.all_dev += +r.dev_q || 0; if (+r.ti_q > 0 && d > g.last) g.last = d; }
        if (d === P.cut) add(g.dd, r);
        if (d >= P.w1Start && d <= P.w1End) add(g.w1, r);
        if (d >= P.w2Start && d <= P.w2End) add(g.w2, r);
      }
      const out = [];
      for (const g of G.values()) {
        const m = g.m; if (!m.ti_q && !m.dev_q && !g.lm.ti_q && !g.all_dev && !g.all_q) continue;
        const row = { site: g.site, name: g.name, tsh: g.tsh, territory: g.territory };
        for (const f of FLD) row[f] = m[f];
        Object.assign(row, {
          ar: X.div(m.ti_q, m.dev_q), avg: X.div(m.ti_v, m.ti_q), basket: X.div(m.ti_sales, m.ti_nota),
          lm_q: P.lmOk ? g.lm.ti_q : null, lm_v: P.lmOk ? g.lm.ti_v : null, lm_dev: P.lmOk ? g.lm.dev_q : null,
          w1_q: g.w1.ti_q * (P.w1f || 1), w2_q: g.w2.ti_q, d_q: g.dd.ti_q, d_dev: g.dd.dev_q,
          ti_all: g.all_q, dev_all: g.all_dev, last_ti: g.last, idle_days: g.last ? (X.D(P.cut) - X.D(g.last)) / 864e5 : null
        });
        row.ar_lm = P.lmOk ? X.div(g.lm.ti_q, g.lm.dev_q) : null;
        row.ar_chg = isNum(row.ar) && isNum(row.ar_lm) ? row.ar - row.ar_lm : null;
        row.mom_q = P.lmOk ? X.chg(m.ti_q, g.lm.ti_q) : null;
        row.wow_q = X.chg(row.w1_q, row.w2_q);
        out.push(row);
      }
      return out.sort((a, b) => b.ti_q - a.ti_q);
    }
  });

  dash.calc('tiday', {
    inputs: ['ti', 'sites', 'period'],
    title: 'Trade-in per hari',
    description: 'Per tanggal di bulan review: unit trade-in, unit HP terjual dan AR% trade-in, dengan AR% tanggal yang sama bulan lalu. Ikut filter.',
    fn: (ti, sites, period) => {
      const P = period[0]; if (!P) return [];
      const p = X.P(), S = new Map(sites.map((s) => [s.site, s])), M = new Map(), L = new Map();
      for (const r of ti) {
        if (!keep(S.get(r.site), p)) continue;
        if (r.date >= P.mStart && r.date <= P.cut) { const o = M.get(r.date) || { q: 0, v: 0, dev: 0 }; o.q += +r.ti_q || 0; o.v += +r.ti_v || 0; o.dev += +r.dev_q || 0; M.set(r.date, o); }
        if (P.lmOk && r.date >= P.pmStart && r.date <= P.pmEnd) { const k = +r.date.slice(8, 10); const o = L.get(k) || { q: 0, dev: 0 }; o.q += +r.ti_q || 0; o.dev += +r.dev_q || 0; L.set(k, o); }
      }
      const out = [];
      for (let d = P.mStart; d <= P.cut; d = X.add(d, 1)) {
        const o = M.get(d) || { q: 0, v: 0, dev: 0 }, lo = L.get(+d.slice(8, 10));
        out.push({ date: d, label: X.dlabel(d), is_cut: d === P.cut, q: o.q, v: o.v, dev: o.dev, ar: X.div(o.q, o.dev), q_lm: lo ? lo.q : null, ar_lm: lo ? X.div(lo.q, lo.dev) : null });
      }
      return out;
    }
  });

  dash.calc('tiseries', {
    inputs: ['tidev', 'sites', 'period'],
    title: 'Seri HP baru yang dibeli dengan trade-in',
    description: 'Unit dan nilai device per brand dan seri di nota yang memakai trade-in, MTD dan bulan lalu periode sama. Ikut filter.',
    fn: (tidev, sites, period) => {
      const P = period[0]; if (!P) return [];
      const p = X.P(), S = new Map(sites.map((s) => [s.site, s])), G = new Map();
      for (const r of tidev) {
        if (!keep(S.get(r.site), p)) continue;
        const cur = r.date >= P.mStart && r.date <= P.cut, lm = P.lmOk && r.date >= P.pmStart && r.date <= P.pmEndSame;
        if (!cur && !lm) continue;
        const k = r.brand + '|' + r.series; const o = G.get(k) || { brand: r.brand, series: r.series, q: 0, v: 0, q_lm: 0 };
        if (cur) { o.q += +r.q || 0; o.v += +r.v || 0; } else o.q_lm += +r.q || 0; G.set(k, o);
      }
      const rows = [...G.values()].filter((o) => o.q > 0); const tq = rows.reduce((a, o) => a + o.q, 0);
      rows.forEach((o) => { o.share = X.div(o.q, tq); o.mom = P.lmOk ? X.chg(o.q, o.q_lm) : null; o.avg = X.div(o.v, o.q); });
      return rows.sort((a, b) => b.q - a.q);
    }
  });

  const DEF = { ti: { k: 'ti_q', dir: -1, q: '', tsh: '', group: false }, titsh: { k: 'ti_q', dir: -1 } };
  window.FSORT = window.FSORT || {};
  for (const k in DEF) window.FSORT[k] = Object.assign({}, DEF[k], window.FSORT[k] || {});
  if (window.FREDRAW) window.FREDRAW.ti = ['titable', 'tshexpand'];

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
  const SUMF = FLD.concat(['lm_q', 'lm_v', 'lm_dev', 'w1_q', 'w2_q', 'd_q', 'd_dev']);
  const agg = (rows, extra) => {
    const o = Object.assign({}, extra);
    for (const f of SUMF) o[f] = rows.reduce((a, r) => a + (isNum(r[f]) ? r[f] : 0), 0);
    const hasLm = rows.some((r) => r.lm_q !== null);
    o.ar = X.div(o.ti_q, o.dev_q); o.avg = X.div(o.ti_v, o.ti_q); o.basket = X.div(o.ti_sales, o.ti_nota);
    o.ar_lm = hasLm ? X.div(o.lm_q, o.lm_dev) : null; o.ar_chg = isNum(o.ar) && isNum(o.ar_lm) ? o.ar - o.ar_lm : null;
    o.mom_q = hasLm ? X.chg(o.ti_q, o.lm_q) : null; o.wow_q = X.chg(o.w1_q, o.w2_q);
    o.n_store = rows.length; o.n_store_ti = rows.filter((r) => r.ti_q > 0).length;
    return o;
  };
  window.FTI = { agg };
  const arCell = (v) => { const c = td(F.pct(v), 'b'); if (isNum(v)) c.style.background = `color-mix(in srgb, ${CT} ${Math.round(6 + 40 * Math.min(1, v / 0.12))}%, transparent)`; return c; };
  const rowCells = (tr, r) => {
    tr.append(td(F.int(r.ti_q), 'b'), td(isNum(r.lm_q) ? F.int(r.lm_q) : '—'), td(F.spct(r.mom_q), tone(r.mom_q)), td(F.int(r.dev_q)), arCell(r.ar), td(F.pct(r.ar_lm)), td(pp(r.ar_chg), tone(r.ar_chg)),
      td(F.int(r.w2_q)), td(F.int(r.w1_q), 'b'), td(F.spct(r.wow_q), tone(r.wow_q)), td(F.jt1(r.ti_v)), td(F.jt1(r.avg)), td(F.jt1(r.basket)));
  };

  dash.draw('tikpi', (el) => {
    const d = dash.data('tisite'); if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok') { el.textContent = '—'; return; }
    const o = agg(d.data, {}); const f = el.dataset.field, v = o[f];
    el.textContent = f === 'ar_chg' ? pp(v) : (F[el.dataset.fmt] || F.text)(v);
    if (el.dataset.tone) { el.classList.remove('ok', 'bad', 'mute'); el.classList.add(tone(v)); }
  });

  dash.draw('tiday', (el) => {
    const d = dash.data('tiday'); if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok' || !d.data.length) { const p = document.createElement('div'); p.className = 'fx-empty'; p.textContent = d.status === 'loading' ? '' : 'Belum ada data.'; el.replaceChildren(p); return; }
    const rows = d.data, hasLm = rows.some((r) => r.q_lm !== null);
    const W = Math.max(280, el.clientWidth), H = 260, m = { t: 22, r: 44, b: 30, l: 40 };
    const x = d3.scaleBand().domain(rows.map((r) => r.date)).range([m.l, W - m.r]).padding(0.16);
    const xi = d3.scaleBand().domain(hasLm ? ['lm', 'cur'] : ['cur']).range([0, x.bandwidth()]).padding(0.06);
    const y = d3.scaleLinear().domain([0, (d3.max(rows, (r) => Math.max(r.q, r.q_lm || 0)) || 1) * 1.15]).nice().range([H - m.b, m.t]);
    const amax = Math.max(0.05, d3.max(rows, (r) => Math.max(r.ar || 0, r.ar_lm || 0)) * 1.2);
    const y2 = d3.scaleLinear().domain([0, amax]).range([H - m.b, m.t]);
    const svg = d3.create('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Unit trade-in per hari dan AR% trade-in');
    svg.append('g').attr('class', 'fx-grid').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat((v) => nf0.format(v))).call((g) => g.select('.domain').remove());
    svg.append('text').attr('class', 'fx-unit').attr('x', m.l - 6).attr('y', 10).attr('text-anchor', 'end').text('unit');
    const step = Math.ceil(rows.length / Math.max(4, Math.floor((W - m.l - m.r) / 34)));
    svg.append('g').attr('class', 'fx-axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(rows.map((r) => r.date).filter((_, i) => i % step === 0)).tickFormat((s) => +s.slice(8, 10)).tickSizeOuter(0));
    svg.append('g').attr('class', 'fx-axis').attr('transform', `translate(${W - m.r},0)`).call(d3.axisRight(y2).ticks(4).tickFormat((v) => nf0.format(v * 100) + '%')).call((g) => g.select('.domain').remove());
    svg.append('text').attr('class', 'fx-unit').attr('x', W - m.r + 6).attr('y', 10).text('AR%');
    const col = svg.append('g').selectAll('g').data(rows).join('g').attr('class', 'fx-col').style('cursor', 'pointer');
    col.append('rect').attr('x', (r) => x(r.date)).attr('width', x.bandwidth()).attr('y', m.t).attr('height', H - m.b - m.t).style('fill', 'transparent');
    if (hasLm) col.append('rect').attr('class', 'fx-bar-lm').attr('x', (r) => x(r.date) + xi('lm')).attr('width', xi.bandwidth()).attr('y', (r) => y(r.q_lm || 0)).attr('height', (r) => y(0) - y(r.q_lm || 0));
    col.append('rect').attr('x', (r) => x(r.date) + xi('cur')).attr('width', xi.bandwidth()).attr('y', (r) => y(r.q)).attr('height', (r) => y(0) - y(r.q)).style('fill', (r) => (r.is_cut ? '#f08c2e' : CT));
    const cx = (r) => x(r.date) + x.bandwidth() / 2;
    if (hasLm) svg.append('path').datum(rows).attr('class', 'fx-ar-lm').attr('d', d3.line().defined((r) => r.ar_lm !== null).x(cx).y((r) => y2(r.ar_lm)));
    svg.append('path').datum(rows).attr('class', 'fx-ar-cur').attr('d', d3.line().defined((r) => r.ar !== null).x(cx).y((r) => y2(r.ar)));
    svg.append('g').selectAll('circle').data(rows.filter((r) => r.ar !== null)).join('circle').attr('class', 'fx-ar-cur-dot').attr('r', 2.6).attr('cx', cx).attr('cy', (r) => y2(r.ar));
    el.replaceChildren(svg.node());
    let t = el.querySelector(':scope > .fx-tip'); if (!t) { t = document.createElement('div'); t.className = 'fx-tip'; t.hidden = true; el.appendChild(t); }
    const line = (k, v) => { const r = document.createElement('div'); r.className = 'r'; const a = document.createElement('span'); a.className = 'k'; a.textContent = k; const b = document.createElement('span'); b.textContent = v; r.append(a, b); return r; };
    col.on('mousemove', (ev, r) => {
      const b = document.createElement('b'); b.textContent = r.label;
      t.replaceChildren(b, line('Unit trade-in', F.int(r.q)), line('Unit tgl sama bln lalu', r.q_lm === null ? '—' : F.int(r.q_lm)), line('HP terjual', F.int(r.dev)), line('AR% trade-in', F.pct(r.ar)), line('AR% bln lalu', F.pct(r.ar_lm)), line('Nilai trade-in', F.rp(r.v)));
      t.hidden = false; const bb = el.getBoundingClientRect(); let px = ev.clientX - bb.left + 12; if (px + t.offsetWidth > bb.width) px = Math.max(0, ev.clientX - bb.left - t.offsetWidth - 12);
      t.style.left = px + 'px'; t.style.top = Math.max(0, ev.clientY - bb.top - t.offsetHeight - 10) + 'px';
    }).on('mouseleave', () => { t.hidden = true; });
  });

  dash.draw('tiseries', (el) => {
    const d = dash.data('tiseries'); if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok') { el.replaceChildren(); return; }
    const rows = d.data.slice(0, 12);
    if (!rows.length) { const p = document.createElement('div'); p.className = 'fx-empty'; p.textContent = 'Belum ada trade-in di periode ini.'; el.replaceChildren(p); return; }
    const mx = rows[0].q || 1;
    const ul = document.createElement('ol'); ul.className = 'fx-rank';
    for (const r of rows) {
      const li = document.createElement('li');
      const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.series; const br = document.createElement('small'); br.textContent = r.brand; nm.appendChild(br);
      const bar = document.createElement('span'); bar.className = 'bar'; const i = document.createElement('i'); i.style.width = (r.q / mx) * 100 + '%'; i.style.background = /APPLE/i.test(r.brand) ? '#14234b' : /SAMSUNG/i.test(r.brand) ? '#1f5fd1' : CT; bar.appendChild(i);
      const v = document.createElement('b'); v.textContent = F.int(r.q) + ' unit';
      const s = document.createElement('small'); s.className = 'sh'; s.textContent = F.pct0(r.share);
      li.append(nm, bar, v, s); ul.appendChild(li);
    }
    el.replaceChildren(ul);
  });

  dash.draw('tibands', (el) => {
    const d = dash.data('tisite'); if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok') { el.replaceChildren(); return; }
    const o = agg(d.data, {}); const tot = BANDS.reduce((a, [k]) => a + (o[k] || 0), 0) || 1;
    const mx = Math.max(...BANDS.map(([k]) => o[k] || 0), 1);
    const ul = document.createElement('ol'); ul.className = 'fx-rank';
    for (const [k, l] of BANDS) {
      const li = document.createElement('li');
      const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = 'Nilai trade-in ' + l;
      const bar = document.createElement('span'); bar.className = 'bar'; const i = document.createElement('i'); i.style.width = ((o[k] || 0) / mx) * 100 + '%'; i.style.background = CT; bar.appendChild(i);
      const v = document.createElement('b'); v.textContent = F.int(o[k] || 0) + ' nota';
      const s = document.createElement('small'); s.className = 'sh'; s.textContent = F.pct0((o[k] || 0) / tot);
      li.append(nm, bar, v, s); ul.appendChild(li);
    }
    el.replaceChildren(ul);
  });

  dash.draw('titsh', (tb) => {
    const d = dash.data('tisite'); if (status(tb, d.status, 15)) return;
    const st = window.FSORT.titsh, out = [];
    const T = d3.group(d.data, (r) => r.territory);
    for (const terr of [...T.keys()].sort()) {
      const rowsT = sortRows([...d3.group(T.get(terr), (r) => r.tsh)].map(([tsh, g]) => agg(g, { tsh, name: tsh })), st);
      for (const r of rowsT) { const tr = document.createElement('tr'); tr.dataset.key = r.tsh; tr.append(td(r.tsh, 'l'), td(r.n_store_ti + '/' + r.n_store)); rowCells(tr, r); out.push(tr); }
      const s = agg(T.get(terr), {}); const tr = document.createElement('tr'); tr.className = 'sub terrtot'; tr.append(td(terr, 'l'), td(s.n_store_ti + '/' + s.n_store)); rowCells(tr, s); out.push(tr);
    }
    if (d.data.length) { const o = agg(d.data, {}); const tr = document.createElement('tr'); tr.className = 'tot'; tr.append(td('Total', 'l'), td(o.n_store_ti + '/' + o.n_store)); rowCells(tr, o); out.push(tr); }
    tb.replaceChildren(...out);
  });

  const pick = (all, st) => all.filter((r) => (!st.q || (r.name + ' ' + r.site + ' ' + r.tsh).toLowerCase().includes(st.q.toLowerCase())) && (!st.tsh || r.tsh === st.tsh));
  const nameCell = (r, sub) => { const c = td('', 'l'); const s = document.createElement('span'); s.className = 'fx-store'; s.textContent = r.name; c.appendChild(s); if (sub) { const t = document.createElement('span'); t.className = 'fx-tag'; t.textContent = sub; c.appendChild(t); } return c; };
  dash.draw('titable', (tb) => {
    const d = dash.data('tisite'); if (status(tb, d.status, 14)) return;
    const st = window.FSORT.ti, rows = pick(d.data, st), out = [];
    const mk = (r, isT) => { const tr = document.createElement('tr'); if (!isT) tr.dataset.key = r.site; tr.appendChild(nameCell(r, isT ? null : r.site + ' · ' + r.tsh)); rowCells(tr, r); return tr; };
    if (!st.group && X.tshTree) { X.tshTree(tb, { st, rows, row: mk, agg, sort: sortRows, draw: 'titable', cols: 14 }); return; }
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

  dash.draw('tinone', (tb) => {
    const d = dash.data('tisite'); if (status(tb, d.status, 6)) return;
    const never = d.data.filter((r) => !r.ti_all && r.dev_all > 0);
    const notm = d.data.filter((r) => r.ti_all > 0 && !r.ti_q && r.dev_q > 0);
    const out = [];
    const list = never.concat(notm);
    if (!list.length) { const tr = document.createElement('tr'); const c = td('Semua store sudah ada trade-in bulan ini.', 'l mute'); c.colSpan = 6; tr.appendChild(c); tb.replaceChildren(tr); return; }
    // filter Territory = Semua: dipisah per territory, dengan subtotal jumlah store & unit device
    const sumRow = (g, label, cls) => {
      const nv = g.filter((r) => !r.ti_all).length; const tr = document.createElement('tr'); tr.className = cls;
      tr.append(td(label, 'l'), td(nv + ' belum pernah · ' + (g.length - nv) + ' belum closing', 'l'), td('—', 'mute'), td('—', 'mute'), td(F.int(d3.sum(g, (r) => r.dev_all || 0))), td(F.int(d3.sum(g, (r) => r.dev_q || 0))));
      return tr;
    };
    const parts = (X.terrSplit && X.terrSplit(list)) || [[null, list]];
    for (const [terr, gT] of parts) {
    const G = d3.group(gT, (r) => r.tsh);
    for (const t of [...G.keys()].sort((a, b) => a.localeCompare(b))) {
      const g = G.get(t), nv = g.filter((r) => !r.ti_all).length;
      const h = document.createElement('tr'); h.className = 'grp'; const c = td('TSH ' + t + ' · ' + nv + ' store belum pernah · ' + (g.length - nv) + ' store belum closing bulan ini', 'l'); c.colSpan = 6; h.appendChild(c); out.push(h);
      const rs = g.slice().sort((a, b) => (!!a.ti_all - !!b.ti_all) || (b.dev_all - a.dev_all));
      for (const r of rs) {
        const tr = document.createElement('tr'); tr.dataset.key = r.site;
        const st = document.createElement('td'); const sp = document.createElement('span'); sp.className = 'fx-st ' + (r.ti_all ? 'is-warn' : 'is-bad'); sp.textContent = r.ti_all ? 'Belum closing bulan ini' : 'Belum pernah sejak 1 Okt'; st.appendChild(sp);
        tr.append(nameCell(r, r.site + ' · ' + r.tsh), st, td(r.last_ti ? X.dlabel(r.last_ti) : '—', r.last_ti ? '' : 'mute'), td(isNum(r.idle_days) ? F.int(r.idle_days) + ' hari' : '—'), td(F.int(r.dev_all)), td(F.int(r.dev_q)));
        out.push(tr);
      }
    }
    if (terr !== null) out.push(sumRow(gT, terr, 'sub terrtot'));
    }
    if (parts.length > 1) out.push(sumRow(list, 'Grand total (' + list.length + ' store)', 'tot'));
    tb.replaceChildren(...out);
  });

  dash.calc('tiach', {
    inputs: ['ti', 'sites', 'period', 'titarget', 'trx'],
    title: 'Achievement target trade-in per TSH',
    description: 'Ikut filter territory / LOB / TSH / BU: target unit trade-in bulan review per TSH, realisasi MTD, achievement, estimasi achievement akhir bulan (MTD / hari berjalan x jumlah hari), bulan lalu penuh, kekurangan ke 100% dan kebutuhan per hari.',
    fn: (ti, sites, period, tgt, trx) => {
      const P = period[0]; if (!P) return [];
      const SS = new Map(), D = new Map();
      const NS = new Map(), NO = new Map(); for (const s of sites) { NS.set(s.tsh, (NS.get(s.tsh) || 0) + 1); SS.set(s.site, { mq: 0, md: 0, aq: 0, ad: 0 }); }
      const p = X.P(), mon = P.cut.slice(0, 7), S = new Map(sites.map((s) => [s.site, s.tsh])), A = new Map(), L = new Map();
      const tset = new Set(sites.filter((s) => keep(s, p)).map((s) => s.tsh));
      for (const r of ti) {
        const t = S.get(r.site); if (!t) continue;
        const z = SS.get(r.site), q = +r.ti_q || 0, dv = +r.dev_q || 0;
        if (r.date <= P.cut) { z.aq += q; z.ad += dv; }
        if (r.date >= P.mStart && r.date <= P.cut) { A.set(t, (A.get(t) || 0) + q); D.set(t, (D.get(t) || 0) + dv); z.mq += q; z.md += dv; }
        if (P.lmOk && r.date >= P.pmStart && r.date <= P.pmEnd) L.set(t, (L.get(t) || 0) + (+r.ti_q || 0));
      }
      for (const s of sites) { const z = SS.get(s.site); if (!z.mq && ((!z.aq && z.ad > 0) || (z.aq > 0 && z.md > 0))) NO.set(s.tsh, (NO.get(s.tsh) || 0) + 1); }
      const left = P.dim - P.day;
      return tgt.filter((t) => t.month === mon).map((t) => {
        const target = +t.target || 0, act = A.get(t.tsh) || 0, est = act / P.day * P.dim;
        return { inf: tset.has(t.tsh) ? 1 : 0, n_site: NS.get(t.tsh) || 0, n_off: NO.get(t.tsh) || 0, dev: D.get(t.tsh) || 0, ar: X.div(act, D.get(t.tsh) || 0), tsh: t.tsh, label: t.label, grp: t.grp, am: t.am, target, act, ach: X.div(act, target), est, est_ach: X.div(est, target), lm: P.lmOk ? (L.get(t.tsh) || 0) : null, vs_lm: P.lmOk ? X.chg(est, L.get(t.tsh) || 0) : null, gap: Math.max(0, target - act), per_day: left > 0 ? Math.max(0, target - act) / left : null, tg: P.day / P.dim };
      });
    }
  });
  const tier = (v) => (!isNum(v) ? '' : v >= 1.1 ? 'Rp 3 jt' : v >= 1 ? 'Rp 2 jt' : v >= 0.9 ? 'Rp 1 jt' : '—');
  const achCell = (v) => { const c = td(F.pct(v), 'b ' + (!isNum(v) ? 'mute' : v >= 0.9 ? 'ach-ok' : 'ach-bad')); return c; };
  const achAgg = (rs, extra) => {
    const o = Object.assign({ target: 0, act: 0, est: 0, lm: 0, n_site: 0, n_off: 0, dev: 0 }, extra);
    for (const r of rs) { o.target += r.target; o.act += r.act; o.est += r.est; o.lm += r.lm || 0; o.n_site += r.n_site || 0; o.n_off += r.n_off || 0; o.dev += r.dev || 0; }
    o.ar = X.div(o.act, o.dev); o.ach = X.div(o.act, o.target); o.est_ach = X.div(o.est, o.target); o.vs_lm = X.chg(o.est, o.lm); o.gap = Math.max(0, o.target - o.act);
    o.per_day = rs[0] && isNum(rs[0].per_day) ? o.gap / Math.max(1, Math.round(o.gap / (rs.reduce((a, r) => a + (r.per_day || 0), 0) || 1)) || 1) : null;
    const left = rs[0] ? Math.round((1 - rs[0].tg) * 30) : 0; o.per_day = rs[0] && rs[0].per_day !== null ? rs.reduce((a, r) => a + (r.per_day || 0), 0) : null;
    return o;
  };
  const achRow = (r, label, cls, me) => {
    const tr = document.createElement('tr'); if (cls) tr.className = cls; if (me) tr.classList.add('me');
    tr.append(td(label, 'l'), td(F.int(r.target)), td(F.int(r.act), 'b'), arCell(r.ar), achCell(r.ach), achCell(r.est_ach), td(F.int(r.est)), td(r.gap ? F.int(r.gap) : '✓', r.gap ? 'bad' : 'ok'), td(isNum(r.per_day) && r.gap ? nf1.format(r.per_day) : '—'), td(F.int(r.n_off) + ' / ' + F.int(r.n_site), r.n_off ? 'bad' : 'mute'));
    return tr;
  };
  dash.draw('tiachkpi', (el) => {
    const d = dash.data('tiach'); if (d.status !== 'loading') el.classList.remove('dash-skeleton');
    if (d.status !== 'ok' || !d.data.length) { el.textContent = '—'; return; }
    const o = achAgg(d.data.filter((r) => r.inf), {}); const f = el.dataset.field;
    const v = f === 'tg' ? d.data[0].tg : o[f];
    el.textContent = (F[el.dataset.fmt] || F.text)(v);
    if (el.dataset.ach) { el.classList.remove('ok', 'bad'); if (isNum(v)) el.classList.add(v >= 0.9 ? 'ok' : 'bad'); }
  });
  dash.draw('tiachtable', (tb) => {
    const d = dash.data('tiach'); if (status(tb, d.status, 10)) return;
    if (!d.data.length) { const tr = document.createElement('tr'); const c = td('Belum ada target untuk bulan review ini.', 'l mute'); c.colSpan = 10; tr.appendChild(c); tb.replaceChildren(tr); return; }
    const me = X.P().tsh, out = [];
    const G = d3.group(d.data.filter((r) => r.inf), (r) => r.grp + '|' + r.am);
    for (const [k, rs] of G) {
      const [grp, am] = k.split('|');
      for (const r of rs) out.push(achRow(r, r.label, '', r.tsh === me));
      out.push(achRow(achAgg(rs, {}), grp + ' (' + am + ')', 'sub terrtot'));
    }
    out.push(achRow(achAgg(d.data, {}), 'Total Region 4', 'tot'));
    tb.replaceChildren(...out);
  });
})();