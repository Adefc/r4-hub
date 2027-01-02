(function () {
  const OP = window.OP;
  const P = () => OP.p();
  const info = () => (OP.rows('info') || [])[0] || null;
  const kRow = (op) => { const r = OP.rows('kpi'); if (!r) return null; const p = P(); return r.find((x) => x.territory === p.terr && x.operator === (op || p.op)) || null; };
  const kW = (op) => OP.w({ territory: P().terr, operator: op || P().op });
  const inTerr = (r) => { const p = P(); return (p.region === 'SEMUA' || r.territory === p.region) && (!p.tsh || r.tsh === p.tsh); };
  const tshRows = () => { const r = OP.rows('tsh'); return r ? r.filter((x) => inTerr(x) && x.operator === P().op) : null; };
  const opLabel = () => (P().op === 'SEMUA' ? 'semua operator' : P().op);
  const terrLabel = () => (P().tsh ? 'TSH ' + P().tsh : P().terr === 'SEMUA' ? 'Semua territory' : P().terr.replace(/\b\w+/g, (s) => s[0] + s.slice(1).toLowerCase()));
  const need = (v) => (v == null ? '—' : v <= 0 ? 'tercapai ✓' : OP.rp(v));
  // Territory = Semua: tabel per TSH/store dikelompokkan per territory, tiap kelompok ditutup baris subtotal
  const TORD = ['BALI NUSRA', 'JATIM 1', 'JATIM 2', 'KALIMANTAN'];
  const terrSort = (a, b) => (((TORD.indexOf(a) + 1) || 99) - ((TORD.indexOf(b) + 1) || 99)) || String(a).localeCompare(String(b));
  const terrName = (T) => String(T || '').replace(/\b\w+/g, (x) => x[0] + x.slice(1).toLowerCase());
  const byTerr = (rows, f) => { const m = new Map(); rows.forEach((r) => { const T = f(r); if (!m.has(T)) m.set(T, []); m.get(T).push(r); }); return [...m.keys()].sort(terrSort).map((T) => [T, m.get(T)]); };
  const GT_ALL = (g) => g.length > 1 || (g[0] && g[0][0] != null);
  const terrGroups = (rows, f) => (P().terr === 'SEMUA' ? byTerr(rows, f) : [[null, rows]]);
  OP.terrGroups = terrGroups; OP.terrName = terrName; OP.byTerr = byTerr;
  const momLabel = () => 'MoM';
  function monthDays(d) {
    const i = info(), out = [];
    if (i) { const s = OP.day(i.month); for (let k = 0; k < i.days_in_month; k++) out.push(d3.utcFormat('%Y-%m-%d')(d3.utcDay.offset(s, k))); }
    return out.length ? out : d.map((r) => r.date);
  }
  const dailyRows = () => { const r = OP.rows('daily'); if (!r) return null; const p = P(); return r.filter((x) => x.territory === p.terr && x.operator === p.op); };

  dash.draw('month', (el) => { const i = info(); el.textContent = i ? OP.month(i.month) : '—'; });
  dash.draw('info', (el) => { const i = info(); el.textContent = i ? String(i[el.dataset.k]) : '—'; });
  dash.draw('cutoff', (el) => { const i = info(); el.textContent = i ? OP.dlong(i.cutoff) : '—'; });
  dash.draw('scope', (el) => { el.textContent = terrLabel() + ' · ' + opLabel(); });

  dash.draw('summary', (el) => {
    const r = kRow(), i = info(); el.replaceChildren(); if (!r) { el.textContent = '—'; return; }
    const w = kW(), T = (t) => el.append(document.createTextNode(t)), B = (t, f, c) => el.append(OP.span(t, 'kpi', f, w, c, 'b'));
    // bulan tanpa target (awal Januari sebelum target masuk): tampilkan MTD dan estimasi saja
    if (!r.target) { T(terrLabel() + ' (' + opLabel() + ') sudah mencapai '); B(OP.rp(r.mtd), 'mtd'); T('. Target ' + (i ? OP.month(i.month) : 'bulan ini') + ' belum ada, jadi % ach dan % estimasi belum dihitung. Dengan laju sekarang estimasi akhir bulan '); B(OP.rp(r.est), 'est'); T('.'); return; }
    T(terrLabel() + ' (' + opLabel() + ') sudah mencapai '); B(OP.rp(r.mtd), 'mtd'); T(' atau '); B(OP.pct(r.ach), 'ach', OP.stat(r.ach / (i ? i.ideal : 1)));
    T(' dari target '); B(OP.rp(r.target), 'target'); T(' (posisi ideal hari ini ' + (i ? OP.pct(i.ideal, 0) : '—') + '). Dengan laju sekarang estimasi akhir bulan ');
    B(OP.rp(r.est), 'est'); T(' = '); B(OP.pct(r.est_pct), 'est_pct', OP.stat(r.est_pct)); T(' dari target');
    if (r.need_daily > 0) { T(', perlu '); B(OP.rp(r.need_daily), 'need_daily'); T(' per hari di ' + (i ? i.days_left : '') + ' hari tersisa.'); } else T(' — target sudah tercapai.');
  });

  dash.draw('tot', (el) => {
    const r = kRow(), f = el.dataset.f, fmt = el.dataset.fmt; el.replaceChildren(); if (!r) { el.textContent = '—'; return; }
    const v = r[f]; const s = OP.span(f === 'need_daily' ? need(v) : f === 'gap' && v != null && v <= 0 ? 'tercapai ✓' : fmt === 'rp' ? OP.rp(v) : fmt === 'pct' ? OP.pct(v) : fmt === 'spct' ? OP.sp(v) : OP.num(v), 'kpi', f, kW());
    if (el.dataset.color === 'est') s.className = OP.stat(v); if (el.dataset.color === 'sign') s.className = OP.cls(v);
    if (el.dataset.color === 'ach') { const i = info(); s.className = OP.stat(v == null || !i ? null : v / i.ideal); }
    el.append(s);
  });
  dash.draw('momlabel', (el) => { el.textContent = momLabel(); });
  dash.draw('weeklabel', (el) => { const i = info(); el.textContent = i ? 'Mgg ini (' + OP.dshort(i.week_start) + '–' + OP.dshort(i.cutoff) + ', ' + i.week_days + ' hari, pro-rata)' : '—'; });
  dash.draw('prevlabel', (el) => { const i = info(); el.textContent = i ? 'mgg lalu (' + OP.dshort(i.prev_week_start) + '–' + OP.dshort(i.prev_week_end) + ')' : '—'; });

  dash.draw('spark', (el) => {
    const rows = dailyRows(), kr = kRow(); el.replaceChildren(); if (!rows) return;
    const kind = el.dataset.kind, color = el.dataset.color;
    let d = rows.map((r) => ({ v: r.rev }));
    if (kind === 'cum') { let s = 0; d = d.map((x) => ({ v: (s += x.v) })); }
    if (kind === 'last7') d = d.slice(-7);
    if (kind === 'last14') d = d.slice(-14);
    const W = el.clientWidth || 200, H = 38;
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('height', H).attr('role', 'img').attr('aria-label', 'Tren kecil');
    const y = d3.scaleLinear().domain([0, Math.max(d3.max(d, (r) => r.v) || 1, kind === 'last7' && kr && kr.need_daily ? kr.need_daily : 0)]).range([H - 2, 3]);
    if (kind === 'last7' || kind === 'last14') {
      const bw = (W - 4) / d.length;
      svg.selectAll('rect').data(d).join('rect').attr('x', (r, i) => 2 + i * bw + 1).attr('width', Math.max(1, bw - 3)).attr('y', (r) => y(Math.max(0, r.v))).attr('height', (r) => H - 2 - y(Math.max(0, r.v))).attr('rx', 1.5)
        .style('fill', color).attr('opacity', (r, i) => (kind === 'last14' && i < d.length - 7 ? 0.35 : 1));
      if (kind === 'last7' && kr && kr.need_daily > 0) svg.append('line').attr('x1', 0).attr('x2', W).attr('y1', y(kr.need_daily)).attr('y2', y(kr.need_daily)).style('stroke', 'var(--color-fg)').attr('stroke-dasharray', '3 3').attr('opacity', .6);
      return;
    }
    const x = d3.scaleLinear().domain([0, Math.max(1, d.length - 1)]).range([2, W - 2]);
    svg.append('path').datum(d).style('fill', color).attr('opacity', .14).attr('d', d3.area().x((r, i) => x(i)).y0(H).y1((r) => y(r.v)));
    svg.append('path').datum(d).attr('fill', 'none').style('stroke', color).attr('stroke-width', 1.8).attr('d', d3.line().x((r, i) => x(i)).y((r) => y(r.v)));
  });

  // mode "per TSH": Semua TSH dipilih di satu territory -> batang ditumpuk per TSH
  const trendTsh = () => { const p = P(); if (p.tsh || p.region === 'SEMUA') return null; const t = OP.rows('tsh'); if (!t) return null;
    return t.filter((x) => x.territory === p.region && x.operator === p.op).sort((a, b) => b.mtd - a.mtd).map((x, k) => ({ name: x.tsh, mtd: x.mtd, color: OP.tshColors[k % OP.tshColors.length] })); };
  dash.draw('trendsub', (el) => { el.textContent = (trendTsh() ? 'warna = TSH · arahkan kursor untuk rincian per TSH · ' : '') + 'abu putus-putus = target/hari · merah = kebutuhan/hari'; });
  dash.draw('trendleg', (el) => {
    el.replaceChildren(); const ts = trendTsh(), p = P();
    const it = (c, t, v) => { const s = OP.el('span'); const i = document.createElement('i'); i.style.background = c; s.append(i, t); if (v != null) s.append(' ', OP.el('b', null, OP.rp(v))); el.append(s); };
    if (ts) ts.forEach((t) => it(t.color, t.name, t.mtd));
    else if (p.op === 'SEMUA') OP.ops.forEach((o) => it(OP.colors[o], o));
    else it(OP.colors[p.op], p.op);
  });
  dash.draw('trend', (el) => {
    const d = dailyRows(), kr = kRow(), i = info(); if (!d) return OP.wait(el, 'daily');
    el.replaceChildren();
    const ts = trendTsh(), all = OP.rows('daily') || [], p = P();
    if (ts) { d.forEach((r, k) => { d[k] = { ...r }; }); const by = new Map(d.map((r) => [r.date, r]));
      all.forEach((x) => { if (x.operator !== p.op || !x.territory.startsWith('TSH:')) return; const r = by.get(x.date); const n = x.territory.slice(4); if (r && ts.some((t) => t.name === n)) r['t:' + n] = x.rev; }); }
    const keys = ts ? ts.map((t) => 't:' + t.name) : OP.ops, col = (k) => (ts ? ts.find((t) => 't:' + t.name === k).color : OP.colors[k]);
    const stacked = !!ts || p.op === 'SEMUA';
    const W = el.clientWidth || 600, H = 230, m = { t: 8, r: 8, b: 22, l: 44 };
    const x = d3.scaleBand().domain(monthDays(d)).range([m.l, W - m.r]).padding(0.22);
    const pace = kr && kr.target && i ? kr.target / i.days_in_month : null;
    const y = d3.scaleLinear().domain([0, Math.max(d3.max(d, (r) => r.rev) || 1, pace || 0, kr && kr.need_daily > 0 ? kr.need_daily : 0) * 1.08]).nice().range([H - m.b, m.t]);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', ts ? 'Penjualan harian per TSH' : 'Penjualan harian');
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat(OP.axis)).call((g) => g.select('.domain').remove());
    const every = W < 520 ? 3 : 2;
    svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickFormat((s, k) => (k % every === 0 ? String(OP.day(s).getUTCDate()) : '')).tickSize(0).tickPadding(6));
    if (stacked) {
      d3.stack().keys(keys).value((r, k) => Math.max(0, r[k] || 0))(d).forEach((layer, li) => {
        svg.append('g').style('fill', col(keys[li])).selectAll('rect').data(layer).join('rect')
          .attr('x', (s) => x(s.data.date)).attr('width', x.bandwidth()).attr('y', (s) => y(s[1])).attr('height', (s) => Math.max(0, y(s[0]) - y(s[1])))
          .style('stroke', ts ? 'var(--color-panel,#fff)' : null).style('stroke-width', ts ? 0.6 : null);
      });
    } else {
      svg.append('g').style('fill', OP.colors[p.op]).selectAll('rect').data(d).join('rect').attr('x', (r) => x(r.date)).attr('width', x.bandwidth()).attr('y', (r) => y(Math.max(0, r.rev))).attr('height', (r) => y(0) - y(Math.max(0, r.rev))).attr('rx', 2);
    }
    const line = (v, dash_, c, label) => { if (!v) return; svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(v)).attr('y2', y(v)).style('stroke', c).attr('stroke-dasharray', dash_).attr('stroke-width', 1.4);
      svg.append('text').attr('x', W - m.r).attr('y', y(v) - 4).attr('text-anchor', 'end').style('fill', c).style('font-weight', 600).text(label); };
    const parts = (r) => (ts ? ts.map((t) => [t.name, OP.rp(r['t:' + t.name] || 0), t.color, OP.pct((r['t:' + t.name] || 0) / (r.rev || 1), 0)]) : stacked ? OP.ops.map((o) => [o, OP.rp(r[o]), OP.colors[o]]) : []);
    line(pace, '6 4', 'var(--color-fg-muted)', 'target/hari ' + OP.rp(pace));
    if (kr && kr.need_daily > 0) line(kr.need_daily, '3 3', '#e0457b', 'butuh/hari ' + OP.rp(kr.need_daily));
    const tip = OP.tip(el);
    svg.append('g').selectAll('rect').data(d).join('rect').attr('x', (r) => x(r.date) - x.step() * x.padding() / 2).attr('width', x.step()).attr('y', m.t).attr('height', H - m.t - m.b).attr('fill', 'transparent')
      .on('mousemove', (ev, r) => { const [px, py] = d3.pointer(ev, el);
        OP.showTip(el, tip, px, py, OP.dlong(r.date), [['Total', OP.rpFull(r.rev)], ...parts(r), ['Unit', OP.num(r.qty)], ['Transaksi', OP.num(r.trx)]]); })
      .on('mouseleave', () => { tip.hidden = true; });
  });

  function donut(el, items, centerTop, centerSub, src, ariaLabel) {
    el.replaceChildren();
    const box = OP.el('div'); el.append(box);
    const S = 128, R = S / 2 - 2;
    const svg = d3.select(box).append('svg').attr('viewBox', `0 0 ${S} ${S}`).attr('role', 'img').attr('aria-label', ariaLabel);
    const g = svg.append('g').attr('transform', `translate(${S / 2},${S / 2})`);
    g.selectAll('path').data(d3.pie().sort(null).value((x) => Math.max(0, x.value))(items)).join('path').attr('d', d3.arc().innerRadius(R * 0.62).outerRadius(R).padAngle(0.012)).style('fill', (a) => a.data.color);
    g.append('text').attr('text-anchor', 'middle').attr('dy', '0.1em').style('font-family', 'var(--bv-head)').style('font-weight', 700).style('font-size', '15px').style('fill', 'var(--color-fg)').text(centerTop);
    g.append('text').attr('text-anchor', 'middle').attr('dy', '1.5em').style('font-size', '9px').style('fill', 'var(--color-fg-muted)').text(centerSub);
    const ul = OP.el('ul', 'bv-leg'); ul.setAttribute('data-source', src);
    const tot = d3.sum(items, (x) => Math.max(0, x.value)) || 1;
    for (const it of items) { const li = OP.el('li'); const i = OP.el('i'); i.style.background = it.color;
      li.append(i, OP.el('span', null, it.label), OP.span(OP.rp(it.value), src, it.field, it.where, null, 'b'), OP.el('small', null, OP.pct(Math.max(0, it.value) / tot, 0))); ul.append(li); }
    el.append(ul);
  }
  dash.draw('donut-tsh', (el) => {
    const d = tshRows(), kr = kRow(); if (!d) return OP.wait(el, 'tsh');
    const s = d.slice().sort((a, b) => b.mtd - a.mtd);
    donut(el, s.map((r, i) => ({ label: r.tsh, value: r.mtd, color: OP.tshColors[i % OP.tshColors.length], field: 'mtd', where: OP.w({ tsh: r.tsh, operator: r.operator }) })),
      kr ? OP.rp(kr.mtd).replace('Rp ', '') : '', 'MTD', 'tsh', 'Kontribusi MTD per TSH');
  });
  dash.draw('donut-mix', (el) => {
    const p = P();
    if (p.op === 'SEMUA') {
      const r = OP.rows('kpi'); if (!r) return OP.wait(el, 'kpi');
      const items = ['Indosat', 'XL Axiata', 'Telkomsel'].map((o) => { const k = r.find((x) => x.territory === p.terr && x.operator === o); return { label: o, value: k ? k.mtd : 0, color: OP.colors[o], field: 'mtd', where: OP.w({ territory: p.terr, operator: o }) }; });
      donut(el, items, 'Operator', 'mix MTD', 'kpi', 'Mix revenue per operator');
    } else {
      const r = OP.rows('mix'); if (!r) return OP.wait(el, 'mix');
      const items = r.filter((x) => x.territory === p.terr && x.operator === p.op && x.rev > 0).map((x) => ({ label: x.tenor, value: x.rev, color: OP.tenorColors[x.tenor], field: 'rev', where: OP.w({ territory: p.terr, operator: p.op, tenor: x.tenor }) }));
      donut(el, items, 'Tenor', p.op, 'mix', 'Mix revenue per tenor');
    }
  });
  dash.draw('mixtitle', (el) => { el.textContent = P().op === 'SEMUA' ? 'Mix per operator' : 'Mix tenor ' + P().op; });

  function hbars(el, items) {
    el.replaceChildren();
    if (!items.length) { el.append(OP.el('div', 'bv-empty', 'Tidak ada data.')); return; }
    const mx = d3.max(items, (x) => x.scale) || 1;
    for (const it of items) {
      const row = OP.el('div', 'bv-hb'); const l = OP.el('span', 'l', it.label); l.title = it.label;
      const t = OP.el('span', 't'); const i = document.createElement('i'); i.style.width = Math.max(1, Math.min(100, 100 * Math.max(0, it.scale) / mx)) + '%'; i.style.background = it.color; t.append(i);
      for (const mk of it.marks || []) { const u = document.createElement('u'); u.style.left = Math.min(100, 100 * mk.at / mx) + '%'; if (mk.soft) u.style.opacity = '.35'; t.append(u); }
      const v = OP.el('span', 'v'); v.append(OP.span(it.text, it.src, it.field, it.where));
      if (it.small) v.append(it.small);
      row.append(l, t, v); el.append(row);
    }
  }
  dash.draw('top5', (el) => {
    const r = OP.rows('stores'); if (!r) return OP.wait(el, 'stores');
    const d = r.filter((x) => inTerr(x) && x.operator === P().op).sort((a, b) => b.mtd - a.mtd).slice(0, 5);
    hbars(el, d.map((x) => ({ label: x.store, scale: x.mtd, text: OP.rp(x.mtd), src: 'stores', field: 'mtd', where: OP.w({ code: x.code, operator: x.operator }), color: '#3b6fe0',
      small: OP.span(OP.pct(x.ach, 0), 'stores', 'ach', OP.w({ code: x.code, operator: x.operator }), OP.stat(x.est_pct), 'small') })));
  });
  dash.draw('tshbars', (el) => {
    const d = tshRows(), i = info(); if (!d) return OP.wait(el, 'tsh');
    const s = d.slice().sort((a, b) => (b.ach ?? -1) - (a.ach ?? -1));
    const mx = Math.max(1.05, d3.max(s, (x) => x.ach || 0));
    hbars(el, s.map((x) => ({ label: x.tsh, scale: x.ach || 0, text: OP.pct(x.ach), src: 'tsh', field: 'ach', where: OP.w({ tsh: x.tsh, operator: x.operator }),
      color: OP.statColor(x.ach == null || !i ? null : x.ach / i.ideal), marks: [{ at: 1 }, ...(i ? [{ at: i.ideal, soft: true }] : [])],
      small: OP.span('est ' + OP.pct(x.est_pct, 0), 'tsh', 'est_pct', OP.w({ tsh: x.tsh, operator: x.operator }), OP.stat(x.est_pct), 'small') })));
    el.querySelectorAll('.bv-hb').forEach((row, k) => { const x = s[k]; row.querySelector('.t i').style.width = Math.min(100, 100 * (x.ach || 0) / mx) + '%';
      row.querySelectorAll('.t u').forEach((u, j) => { u.style.left = (100 * (j === 0 ? 1 : (i ? i.ideal : 1)) / mx) + '%'; }); });
  });
  dash.draw('opbars', (el) => {
    const r = OP.rows('kpi'); if (!r) return OP.wait(el, 'kpi');
    const p = P(); const d = ['Indosat', 'XL Axiata', 'Telkomsel'].map((o) => r.find((x) => x.territory === p.terr && x.operator === o)).filter(Boolean);
    const mx = Math.max(1.05, d3.max(d, (x) => x.est_pct || 0));
    el.replaceChildren();
    for (const x of d) {
      const w = OP.w({ territory: p.terr, operator: x.operator });
      const box = OP.el('div', 'bv-opb'); if (p.op !== 'SEMUA' && p.op !== x.operator) box.style.opacity = '.45';
      const head = OP.el('div', 'h'); const nm = OP.el('b', null, x.operator); const dot = OP.el('i'); dot.style.background = OP.colors[x.operator]; nm.prepend(dot);
      const val = OP.el('span'); val.append(OP.span(OP.rp(x.mtd), 'kpi', 'mtd', w), ' / ', OP.span(OP.rp(x.target), 'kpi', 'target', w, 'mute'));
      head.append(nm, val);
      const t = OP.el('div', 't'); const a = document.createElement('i'); a.style.width = Math.min(100, 100 * (x.ach || 0) / mx) + '%'; a.style.background = OP.colors[x.operator];
      const e = document.createElement('i'); e.className = 'e'; e.style.width = Math.min(100, 100 * (x.est_pct || 0) / mx) + '%'; e.style.borderColor = OP.colors[x.operator];
      const u = document.createElement('u'); u.style.left = (100 / mx) + '%'; t.append(e, a, u);
      const foot = OP.el('div', 'f'); foot.append('Ach ', OP.span(OP.pct(x.ach), 'kpi', 'ach', w, null, 'b'), ' · Est ', OP.span(OP.pct(x.est_pct), 'kpi', 'est_pct', w, OP.stat(x.est_pct), 'b'),
        ' · Butuh/hari ', OP.span(need(x.need_daily), 'kpi', 'need_daily', w, null, 'b'), ' · WoW ', OP.span(OP.sp(x.wow), 'kpi', 'wow', w, OP.cls(x.wow), 'b'));
      box.append(head, t, foot); el.append(box);
    }
  });
  dash.draw('bubars', (el) => {
    const r = OP.rows('bu'), i = info(); if (!r) return OP.wait(el, 'bu');
    const p = P(); const d = r.filter((x) => x.territory === p.terr && x.operator === p.op && x.target > 0).sort((a, b) => b.mtd - a.mtd);
    const mx = Math.max(1.05, d3.max(d, (x) => x.ach || 0));
    hbars(el, d.map((x) => ({ label: x.bu + ' · ' + x.active + '/' + x.stores, scale: x.ach || 0, text: OP.rp(x.mtd), src: 'bu', field: 'mtd', where: OP.w({ territory: p.terr, operator: p.op, bu: x.bu }),
      color: OP.statColor(x.ach == null || !i ? null : x.ach / i.ideal), marks: [{ at: 1 }],
      small: OP.span(OP.pct(x.ach, 0), 'bu', 'ach', OP.w({ territory: p.terr, operator: p.op, bu: x.bu }), 'mute', 'small') })));
    el.querySelectorAll('.bv-hb').forEach((row, k) => { row.querySelector('.t i').style.width = Math.min(100, 100 * (d[k].ach || 0) / mx) + '%'; const u = row.querySelector('.t u'); if (u) u.style.left = (100 / mx) + '%'; });
  });

  dash.draw('cumchart', (el) => {
    const d = dailyRows(), kr = kRow(); if (!d) return OP.wait(el, 'daily');
    el.replaceChildren();
    let s = 0; const cum = d.map((r) => ({ date: r.date, v: (s += r.rev) }));
    const days = monthDays(d); const avg = kr ? kr.avg_daily : 0;
    const proj = []; if (cum.length) { const last = cum[cum.length - 1]; let v = last.v; proj.push(last); days.slice(days.indexOf(last.date) + 1).forEach((dd) => proj.push({ date: dd, v: (v += avg) })); }
    const path = kr && kr.target ? days.map((dd, k) => ({ date: dd, v: kr.target / days.length * (k + 1) })) : [];
    const W = el.clientWidth || 500, H = 230, m = { t: 12, r: 12, b: 22, l: 48 };
    const x = d3.scalePoint().domain(days).range([m.l, W - m.r]);
    const y = d3.scaleLinear().domain([0, (d3.max([...cum, ...proj, ...path], (r) => r.v) || 1) * 1.05]).nice().range([H - m.b, m.t]);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Kumulatif MTD dibanding jalur target');
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat(OP.axis)).call((g) => g.select('.domain').remove());
    const every = W < 520 ? 5 : 3;
    svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickFormat((t, k) => (k % every === 0 ? String(OP.day(t).getUTCDate()) : '')).tickSize(0).tickPadding(6));
    const L = d3.line().x((r) => x(r.date)).y((r) => y(r.v));
    if (path.length) { svg.append('path').datum(path).attr('fill', 'none').style('stroke', 'var(--color-fg-muted)').attr('stroke-dasharray', '6 4').attr('stroke-width', 1.4).attr('d', L);
      svg.append('text').attr('x', W - m.r).attr('y', y(kr.target) - 6).attr('text-anchor', 'end').style('fill', 'var(--color-fg)').style('font-weight', 600).text('Target ' + OP.rp(kr.target)); }
    svg.append('path').datum(cum).style('fill', '#1f9d6b').attr('opacity', .12).attr('d', d3.area().x((r) => x(r.date)).y0(H - m.b).y1((r) => y(r.v)));
    svg.append('path').datum(cum).attr('fill', 'none').style('stroke', '#1f9d6b').attr('stroke-width', 2.2).attr('d', L);
    svg.append('path').datum(proj).attr('fill', 'none').style('stroke', '#1f9d6b').attr('stroke-width', 2).attr('stroke-dasharray', '2 4').attr('stroke-linecap', 'round').attr('d', L);
    if (proj.length > 1 && kr) { const e = proj[proj.length - 1]; svg.append('circle').attr('cx', x(e.date)).attr('cy', y(e.v)).attr('r', 4).style('fill', OP.statColor(kr.est_pct));
      svg.append('text').attr('x', x(e.date) - 6).attr('y', y(e.v) + 16).attr('text-anchor', 'end').style('fill', OP.statColor(kr.est_pct)).style('font-weight', 600).text('Est. ' + OP.rp(kr.est) + ' (' + OP.pct(kr.est_pct, 0) + ')'); }
    const tip = OP.tip(el);
    svg.append('g').selectAll('rect').data(cum).join('rect').attr('x', (r) => x(r.date) - x.step() / 2).attr('width', x.step()).attr('y', m.t).attr('height', H - m.t - m.b).attr('fill', 'transparent')
      .on('mousemove', (ev, r) => { const [px, py] = d3.pointer(ev, el); const k = days.indexOf(r.date);
        OP.showTip(el, tip, px, py, 's/d ' + OP.dlong(r.date), [['Kumulatif', OP.rpFull(r.v)], ...(path.length ? [['Jalur target', OP.rpFull(path[k].v)], ['Selisih', OP.rp(r.v - path[k].v)]] : [])]); })
      .on('mouseleave', () => { tip.hidden = true; });
  });

  dash.draw('gauge', (el) => {
    const r = kRow(); if (!r) return OP.wait(el, 'kpi');
    el.replaceChildren();
    const W = Math.min(280, el.clientWidth || 280), H = W / 2 + 14, R = W / 2 - 12, v = r.est_pct || 0, a = r.ach || 0, mx = 1.2;
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Estimasi dibanding target');
    const g = svg.append('g').attr('transform', `translate(${W / 2},${H - 8})`);
    const ang = (t) => -Math.PI / 2 + Math.PI * Math.min(1, t / mx);
    const arc = d3.arc().innerRadius(R * 0.74).outerRadius(R).cornerRadius(5);
    const arc2 = d3.arc().innerRadius(R * 0.6).outerRadius(R * 0.7).cornerRadius(4);
    g.append('path').attr('d', arc({ startAngle: -Math.PI / 2, endAngle: Math.PI / 2 })).style('fill', 'var(--cds-chart-grid)');
    g.append('path').attr('d', arc({ startAngle: -Math.PI / 2, endAngle: ang(v) })).style('fill', OP.statColor(r.est_pct));
    g.append('path').attr('d', arc2({ startAngle: -Math.PI / 2, endAngle: ang(a) })).style('fill', '#3b6fe0');
    const t100 = ang(1); g.append('line').attr('x1', Math.sin(t100) * R * 0.56).attr('y1', -Math.cos(t100) * R * 0.56).attr('x2', Math.sin(t100) * (R + 6)).attr('y2', -Math.cos(t100) * (R + 6)).style('stroke', 'var(--color-fg)').attr('stroke-width', 2);
    const n = OP.span(OP.pct(r.est_pct), 'kpi', 'est_pct', kW(), 'bv-gnum'); n.style.color = OP.statColor(r.est_pct);
    const leg = OP.el('div', 'bv-gleg'); const l1 = OP.el('span'); const i1 = OP.el('i'); i1.style.background = OP.statColor(r.est_pct); l1.append(i1, 'Estimasi');
    const l2 = OP.el('span'); const i2 = OP.el('i'); i2.style.background = '#3b6fe0'; l2.append(i2, 'Ach MTD ', OP.span(OP.pct(r.ach), 'kpi', 'ach', kW(), null, 'b'));
    const l3 = OP.el('span'); const i3 = OP.el('i'); i3.style.cssText = 'background:var(--color-fg);width:3px'; l3.append(i3, 'Target 100%');
    leg.append(l1, l2, l3);
    el.append(n, OP.el('div', 'bv-gcap', 'Estimasi akhir bulan vs target'), leg);
  });

  dash.draw('onetsh', (el) => { document.documentElement.classList.toggle('op-onetsh', !!P().tsh); el.textContent = ''; });
  dash.draw('insights', (el) => {
    const kr = kRow(), tsh = tshRows(), st = OP.rows('stores'), i = info(), p = P(); el.replaceChildren();
    if (!kr || !tsh || !st || !i) { el.append(OP.el('li', null, '—')); return; }
    const w = kW(), B = (t, src, f, wh, c) => OP.span(t, src, f, wh, c, 'b');
    const item = (icon, color, parts) => { const li = OP.el('li'); const d = OP.el('span', 'd', icon); d.style.background = color; const s = OP.el('span'); parts.forEach((x) => s.append(x)); li.append(d, s); el.append(li); };
    if (!kr.target) item('i', '#9aa5b8', ['Target ' + OP.month(i.month) + ' belum ada: % ach, % estimasi dan butuh/hari tampil — sampai target masuk. Estimasi akhir bulan ', B(OP.rp(kr.est), 'kpi', 'est', w), '.']);
    else item(kr.est_pct >= 1 ? '✓' : '!', OP.statColor(kr.est_pct), ['Estimasi ' + opLabel() + ' ', B(OP.pct(kr.est_pct), 'kpi', 'est_pct', w, OP.stat(kr.est_pct)), ' dari target' + (kr.need_daily > 0 ? '; butuh ' : '.'), ...(kr.need_daily > 0 ? [B(OP.rp(kr.need_daily), 'kpi', 'need_daily', w), '/hari vs rata-rata 7 hari terakhir ', B(OP.rp(kr.avg7), 'kpi', 'avg7', w), '.'] : [])]);
    if (p.op === 'SEMUA') {
      const ks = OP.rows('kpi').filter((x) => x.territory === p.terr && ['Indosat', 'XL Axiata', 'Telkomsel'].includes(x.operator)).sort((a, b) => (a.est_pct ?? 9) - (b.est_pct ?? 9));
      if (ks[0]) item('▼', OP.colors[ks[0].operator], ['Operator paling tertinggal: ' + ks[0].operator + ' (est ', B(OP.pct(ks[0].est_pct), 'kpi', 'est_pct', OP.w({ territory: p.terr, operator: ks[0].operator }), OP.stat(ks[0].est_pct)), '), terbaik ' + ks[ks.length - 1].operator + ' (', B(OP.pct(ks[ks.length - 1].est_pct), 'kpi', 'est_pct', OP.w({ territory: p.terr, operator: ks[ks.length - 1].operator }), OP.stat(ks[ks.length - 1].est_pct)), ').']);
    }
    const tt = tsh.filter((x) => x.est_pct != null).sort((a, b) => b.est_pct - a.est_pct);
    if (tt.length > 1) { const a = tt[0], z = tt[tt.length - 1];
      item('★', '#3b6fe0', ['TSH terbaik ' + a.tsh + ' (est ', B(OP.pct(a.est_pct), 'tsh', 'est_pct', OP.w({ tsh: a.tsh, operator: a.operator }), OP.stat(a.est_pct)), ')' + (tt.length > 1 ? '; paling perlu dorongan ' + z.tsh + ' (est ' : '.'), ...(tt.length > 1 ? [B(OP.pct(z.est_pct), 'tsh', 'est_pct', OP.w({ tsh: z.tsh, operator: z.operator }), OP.stat(z.est_pct)), ', butuh ', B(need(z.need_daily), 'tsh', 'need_daily', OP.w({ tsh: z.tsh, operator: z.operator })), '/hari).'] : [])]); }
    if (kr.wow != null) item(kr.wow >= 0 ? '▲' : '▼', kr.wow >= 0 ? '#1f9d6b' : '#e0457b', ['Minggu ini (pro-rata ' + i.week_days + ' hari) ', kr.wow >= 0 ? 'naik ' : 'turun ', B(OP.pct(Math.abs(kr.wow)), 'kpi', 'wow', w, OP.cls(kr.wow)), ' vs minggu lalu.']);
    if (kr.mom != null) item('◆', '#7c4ddb', ['Estimasi vs bulan lalu: ', B(OP.sp(kr.mom), 'kpi', 'mom', w, OP.cls(kr.mom)), '.']);
    if (kr.ar != null) item('%', '#e0457b', ['Attach rate operator ', B(OP.pct(kr.ar), 'kpi', 'ar', w), ' (', B(OP.num(kr.qty), 'kpi', 'qty', w), ' unit operator dari ', B(OP.num(kr.dev), 'kpi', 'dev', w), ' unit HP/iPhone).']);
    const ss = st.filter((x) => inTerr(x) && x.operator === p.op);
    const crit = ss.filter((x) => x.est_pct != null && x.est_pct < 0.85).length;
    item('●', '#e07b39', [B(OP.num(crit), null, null, null, 'bad'), ' dari ' + ss.filter((x) => x.target > 0).length + ' store ber-target estimasinya <85%; ', B(OP.num(kr.zero), 'kpi', 'zero', w), ' store belum ada jualan, ', B(OP.num(kr.idle3), 'kpi', 'idle3', w), ' store tidak jualan ≥3 hari.']);
  });

  dash.draw('heat', (el) => {
    const rows = OP.rows('mix'); if (!rows) return OP.wait(el, 'mix');
    el.replaceChildren();
    const p = P(); const d = rows.filter((r) => r.territory === p.terr);
    const tenors = ['Prepaid', '1 Bulan', '3 Bulan', '6 Bulan', '12 Bulan', '24 Bulan', 'Lainnya'].filter((t) => d.some((r) => r.tenor === t && r.rev));
    const opsShown = OP.ops.filter((o) => d.some((r) => r.operator === o && r.rev));
    const mx = d3.max(d, (r) => r.rev) || 1;
    const t = OP.el('table', 'bv-heat'); const hr = t.createTHead().insertRow(); hr.append(OP.el('th'));
    tenors.forEach((x) => hr.append(OP.el('th', null, x)));
    const tb = t.createTBody();
    opsShown.forEach((o) => {
      const tr = tb.insertRow(); tr.append(OP.el('th', 'rh', o)); if (p.op !== 'SEMUA' && p.op !== o) tr.style.opacity = '.4';
      tenors.forEach((x) => { const r = d.find((q) => q.operator === o && q.tenor === x); const v = r ? r.rev : 0;
        const td = tr.insertCell(); td.append(OP.span(v ? OP.rp(v).replace('Rp ', '') : '–', 'mix', 'rev', OP.w({ territory: p.terr, operator: o, tenor: x })));
        const pc = Math.round(8 + 72 * Math.sqrt(Math.max(0, v) / mx)); td.style.background = v ? `color-mix(in srgb, ${OP.colors[o]} ${pc}%, transparent)` : 'transparent';
        if (pc > 50 && o !== 'Indosat') td.style.color = '#fff'; });
    });
    el.append(t);
  });

  function achCell(ach, ideal) {
    const c = OP.el('span', 'bv-cb'); const bar = OP.el('span', 'bar'); const i = document.createElement('i'); i.style.width = Math.min(100, 100 * (ach || 0)) + '%'; i.style.background = OP.statColor(ach == null || !ideal ? null : ach / ideal); bar.append(i);
    if (ideal) { const u = document.createElement('u'); u.style.left = (100 * ideal) + '%'; bar.append(u); }
    c.append(OP.el('span', null, OP.pct(ach)), bar); return c;
  }
  dash.draw('tshtable', (el) => {
    // 1 TSH dipilih: scorecard per TSH cuma 1 baris yang sama dengan kartu KPI di atas, jadi disembunyikan
    const one = !!P().tsh;
    ['scorecard', 'fw-tsh'].forEach((id) => { const x = document.getElementById(id); if (x) x.style.display = one ? 'none' : ''; });
    document.querySelectorAll('a[href="#scorecard"]').forEach((a) => { a.style.display = one ? 'none' : ''; });
    document.querySelectorAll('.dash-bnav-i').forEach((b) => { if (b.textContent.trim() === 'Scorecard TSH') b.style.display = one ? 'none' : ''; });
    const d = tshRows(), kr = kRow(), i = info(); if (!d) return OP.wait(el, 'tsh');
    el.replaceChildren();
    const p = P(); const s = d.slice().sort((a, b) => b.mtd - a.mtd); const semua = p.op === 'SEMUA';
    const t = OP.el('table', 'bv-tbl'); t.setAttribute('data-source', 'tsh'); t.setAttribute('data-row-key', 'tsh,operator');
    const cols = [['TSH', 'tsh', ''], ...(p.terr === 'SEMUA' ? [['Territory', 'territory', 'l opt']] : []), ['Store', 'active', 'opt'], ['Target', 'target', ''], ['MTD', 'mtd', ''], ['% Ach', 'ach', ''], ['Estimasi', 'est', 'opt'], ['% Est', 'est_pct', ''], ['Butuh/hari', 'need_daily', 'opt'], ['WoW', 'wow', ''], [momLabel(), 'mom', ''], ['AR', 'ar', ''], ['Unit', 'qty', 'opt'], ...(semua ? [['Mix I · X · T', null, 'opt']] : [])];
    const hr = t.createTHead().insertRow(); cols.forEach(([l, f, c]) => { const th = OP.el('th', c || null, l); if (f) th.setAttribute('data-field', f); hr.append(th); });
    const tb = t.createTBody();
    // Semua territory: TSH dikelompokkan per territory (urut MTD di dalam grup) + subtotal tiap territory
    const totLine = (tr, kr, w, label) => {
      const add = (x, c) => { const td = tr.insertCell(); if (c) td.className = c; if (x instanceof Node) td.append(x); else td.textContent = x; return td; };
      add(label); if (p.terr === 'SEMUA') add('', 'opt');
      const sc = add('', 'opt'); sc.append(OP.span(OP.num(kr.active), 'kpi', 'active', w), '/', OP.span(OP.num(kr.stores), 'kpi', 'stores', w));
      add(OP.span(OP.rp(kr.target), 'kpi', 'target', w)); add(OP.span(OP.rp(kr.mtd), 'kpi', 'mtd', w)); add(OP.span(OP.pct(kr.ach), 'kpi', 'ach', w));
      add(OP.span(OP.rp(kr.est), 'kpi', 'est', w), 'opt'); add(OP.span(OP.pct(kr.est_pct), 'kpi', 'est_pct', w, OP.stat(kr.est_pct))); add(OP.span(need(kr.need_daily), 'kpi', 'need_daily', w), 'opt');
      add(OP.span(OP.sp(kr.wow), 'kpi', 'wow', w, OP.cls(kr.wow))); add(OP.span(OP.sp(kr.mom), 'kpi', 'mom', w, OP.cls(kr.mom))); add(OP.span(OP.pct(kr.ar), 'kpi', 'ar', w)); add(OP.span(OP.num(kr.qty), 'kpi', 'qty', w), 'opt');
      if (semua) add('', 'opt'); };
    const grouped = p.terr === 'SEMUA' && !p.tsh;
    const TORD = ['BALI NUSRA', 'JATIM 1', 'JATIM 2', 'KALIMANTAN'];
    const terrs = grouped ? [...new Set(s.map((x) => x.territory))].sort((a, b) => ((TORD.indexOf(a) + 1) || 99) - ((TORD.indexOf(b) + 1) || 99) || a.localeCompare(b)) : [null];
    const kAll = OP.rows('kpi') || [];
    for (const T of terrs) {
    for (const r of (T == null ? s : s.filter((x) => x.territory === T))) {
      const tr = tb.insertRow(); tr.setAttribute('data-key', r.tsh + ',' + r.operator);
      const add = (x, c) => { const td = tr.insertCell(); if (c) td.className = c; if (x instanceof Node) td.append(x); else td.textContent = x; return td; };
      add(OP.el('b', null, r.tsh)); if (p.terr === 'SEMUA') add(r.territory, 'l opt mute');
      add(r.active + '/' + r.stores, 'opt' + (r.zero ? ' bad' : '')); add(OP.rp(r.target)); add(OP.rp(r.mtd)); add(achCell(r.ach, i && i.ideal));
      add(OP.rp(r.est), 'opt'); add(OP.el('span', 'bv-chip ' + OP.stat(r.est_pct), OP.pct(r.est_pct))); add(need(r.need_daily), 'opt' + (r.need_daily != null && r.need_daily <= 0 ? ' ok' : ''));
      add(OP.sp(r.wow), OP.cls(r.wow)); add(OP.sp(r.mom), OP.cls(r.mom)); add(OP.pct(r.ar)); add(OP.num(r.qty), 'opt');
      if (semua) { const mc = OP.el('span', 'bv-mixc'); const mini = OP.el('span', 'bv-mini');
        [['mix_indosat', 'Indosat'], ['mix_xl', 'XL Axiata'], ['mix_telkomsel', 'Telkomsel']].forEach(([f, o]) => { const q = document.createElement('i'); q.style.width = ((r[f] || 0) * 100) + '%'; q.style.background = OP.colors[o]; mini.append(q); });
        mc.append(mini, OP.el('span', 'bv-mixt', `${OP.pct(r.mix_indosat, 0)} · ${OP.pct(r.mix_xl, 0)} · ${OP.pct(r.mix_telkomsel, 0)}`)); add(mc, 'opt'); }
    }
    if (T != null) { const kt = kAll.find((x) => x.territory === T && x.operator === p.op);
      if (kt) { const tr = tb.insertRow(); tr.className = 'tot op-subtot'; totLine(tr, kt, OP.w({ territory: T, operator: p.op }), T); } }
    }
    if (kr) {
      const tf = OP.el('tfoot'); const tr = OP.el('tr', 'tot tshtot'); tf.append(tr); const w = kW();
      const add = (x, c) => { const td = tr.insertCell(); if (c) td.className = c; if (x instanceof Node) td.append(x); else td.textContent = x; return td; };
      add('Total ' + terrLabel()); if (p.terr === 'SEMUA') add('', 'opt');
      const sc = add('', 'opt'); sc.append(OP.span(OP.num(kr.active), 'kpi', 'active', w), '/', OP.span(OP.num(kr.stores), 'kpi', 'stores', w));
      add(OP.span(OP.rp(kr.target), 'kpi', 'target', w)); add(OP.span(OP.rp(kr.mtd), 'kpi', 'mtd', w)); add(OP.span(OP.pct(kr.ach), 'kpi', 'ach', w));
      add(OP.span(OP.rp(kr.est), 'kpi', 'est', w), 'opt'); add(OP.span(OP.pct(kr.est_pct), 'kpi', 'est_pct', w, OP.stat(kr.est_pct))); add(OP.span(need(kr.need_daily), 'kpi', 'need_daily', w), 'opt');
      add(OP.span(OP.sp(kr.wow), 'kpi', 'wow', w, OP.cls(kr.wow))); add(OP.span(OP.sp(kr.mom), 'kpi', 'mom', w, OP.cls(kr.mom))); add(OP.span(OP.pct(kr.ar), 'kpi', 'ar', w)); add(OP.span(OP.num(kr.qty), 'kpi', 'qty', w), 'opt');
      if (semua) add('', 'opt');
      t.append(tf);
    }
    el.append(t);
  });

  dash.draw('tshpill', (sel) => {
    const r = OP.rows('tsh'), p = P(); if (!r) { sel.replaceChildren(new Option('Semua TSH', 'SEMUA')); return; }
    const d = [...new Set(r.filter((x) => (p.region === 'SEMUA' || x.territory === p.region) && x.operator === 'SEMUA').sort((a, b) => b.mtd - a.mtd).map((x) => x.tsh))];
    sel.replaceChildren(new Option('Semua TSH', 'SEMUA'), ...d.map((n) => new Option(n, n))); sel.value = p.tsh || 'SEMUA';
    sel.onchange = () => { const v = sel.value; OP.busy(() => dash.setParams({ tsh: v })); };
  });
  // pencapaian per operator untuk satu store: % ach (tebal) + estimasi, warna sesuai threshold provider
  const provIdx = () => { const m = new Map(); (OP.rows('stores') || []).forEach((x) => { if (x.operator !== 'SEMUA') m.set(x.code + '|' + x.operator, x); }); return m; };
  const provCell = (x, o) => { const sp = OP.el('span', 'op-pc ' + (x && x.target ? passCls(x, OP.thr[o]) : 'mute'));
    if (!x || !x.target) { sp.textContent = x && x.mtd > 0 ? 'tanpa target' : '—'; return sp; }
    sp.append(OP.el('b', null, OP.pct(x.ach, 0)), OP.el('small', null, 'est ' + OP.pct(x.est_pct, 0)));
    sp.title = o + ': MTD ' + OP.rp(x.mtd) + ' dari target ' + OP.rp(x.target) + ' · estimasi ' + OP.pct(x.est_pct) + ' (threshold ' + OP.pct(OP.thr[o], 0) + ')'; return sp; };
  const provTh = (o) => { const th = OP.el('th', 'op-pch'); const i = document.createElement('i'); i.className = 'cmp-dot'; i.style.background = OP.colors[o]; th.append(i, (o === 'XL Axiata' ? 'XL' : o) + ' ach · est'); th.title = 'threshold ' + OP.pct(OP.thr[o], 0); return th; };
  OP.provIdx = provIdx; OP.provCell = provCell; OP.provTh = provTh;
  function storeBase() { const r = OP.rows('stores'); if (!r) return null; let d = r.filter((x) => inTerr(x) && x.operator === P().op); const t = P().tsh; if (t) d = d.filter((x) => x.tsh === t); return d; }
  function filtered() {
    let d = storeBase(); if (!d) return null; const st = OP.st;
    if (st.status) d = d.filter((x) => OP.stat(x.est_pct) === st.status);
    if (st.q) d = d.filter((x) => (x.store + ' ' + x.code + ' ' + x.tsh + ' ' + x.bu).toLowerCase().includes(st.q));
    const pk = typeof st.sort === 'string' && st.sort.startsWith('p:') ? st.sort.slice(2) : null, px = pk ? provIdx() : null;
    const gv = (r) => { if (!pk) return r[st.sort]; const x = px.get(r.code + '|' + pk); return x && x.target ? x.ach : null; };
    return d.slice().sort((a, b) => { const x = gv(a), y = gv(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * st.dir; });
  }
  dash.draw('storecount', (el) => { const d = filtered(), all = storeBase(); el.textContent = d ? `${d.length} dari ${all.length} store` : '—'; });
  dash.draw('stores', (el) => {
    const d = filtered(), i = info(); if (!d) return OP.wait(el, 'stores');
    el.replaceChildren();
    const p = P(), st = OP.st, semua = p.op === 'SEMUA';
    const t = OP.el('table', 'bv-tbl'); t.setAttribute('data-source', 'stores'); t.setAttribute('data-row-key', 'code,operator');
    const cols = [['Store', 'store', ''], ['TSH', 'tsh', 'l opt'], ['Target', 'target', 'opt'], ['MTD', 'mtd', ''], ['% Ach', 'ach', ''], ['% Est', 'est_pct', ''], ['Butuh/hari', 'need_daily', 'opt'], ['WoW', 'wow', 'opt'], [momLabel(), 'mom', ''], ['AR', 'ar', ''], ['Unit', 'qty', 'opt'], ...(semua ? [['Mix I · X · T', null, 'opt']] : []), ['No-sale', 'nosale_days', 'opt']];
    const hr = t.createTHead().insertRow(); const px = semua ? provIdx() : null;
    if (!semua && typeof st.sort === 'string' && st.sort.startsWith('p:')) { st.sort = 'est_pct'; st.dir = -1; }
    const sortTh = (th, f) => { th.tabIndex = 0; th.setAttribute('role', 'button');
      const go = () => { if (st.sort === f) st.dir = -st.dir; else { st.sort = f; st.dir = ['store', 'tsh'].includes(f) ? 1 : -1; } dash.draw('stores'); dash.draw('storecount'); };
      th.addEventListener('click', go); th.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); };
    cols.forEach(([l, f, c]) => { const th = OP.el('th', ((f ? 'sortable ' : '') + c + (st.sort === f ? ' sorted' : '')).trim() || null, l + (st.sort === f ? (st.dir < 0 ? ' ↓' : ' ↑') : '')); if (f) { th.setAttribute('data-field', f);
      sortTh(th, f); } hr.append(th);
      if (semua && f === 'est_pct') OPS3.forEach((o) => { const pf = 'p:' + o, ph = provTh(o); ph.classList.add('sortable'); if (st.sort === pf) { ph.classList.add('sorted'); ph.append(st.dir < 0 ? ' ↓' : ' ↑'); } ph.title += ' · klik untuk urutkan % ach'; sortTh(ph, pf); hr.append(ph); }); });
    const tb = t.createTBody();
    const sumRow = (rows, label, TK) => { const T = { store: label, sub: true }; ['target', 'mtd', 'est', 'need_daily', 'qty', 'dev', 'w_cur', 'w_prev', 'okt'].forEach((f) => { T[f] = d3.sum(rows, (x) => x[f] || 0); });
      T.ach = T.target ? T.mtd / T.target : null; T.est_pct = T.target ? T.est / T.target : null; const kt = !st.status && !st.q ? (OP.rows('kpi') || []).find((q) => q.territory === TK && q.operator === p.op) : null; T.wow = kt ? kt.wow : null; T.mom = kt ? kt.mom : null; T.ar = T.dev ? T.qty / T.dev : null;
      T.prov = {}; OPS3.forEach((o) => { const xs = rows.map((x) => px && px.get(x.code + '|' + o)).filter(Boolean); const tg = d3.sum(xs, (x) => x.target || 0), mt = d3.sum(xs, (x) => x.mtd || 0), es = d3.sum(xs, (x) => x.est || 0);
        T.prov[o] = { target: tg, mtd: mt, est: es, ach: tg ? mt / tg : null, est_pct: tg ? es / tg : null }; }); return T; };
    const subLine = (S) => { const tr = tb.insertRow(); tr.className = 'tot op-subtot'; const add = (x, c) => { const td = tr.insertCell(); if (c) td.className = c; if (x instanceof Node) td.append(x); else td.textContent = x; return td; };
      add(S.store); add('', 'l opt'); add(OP.rp(S.target), 'opt'); add(OP.rp(S.mtd)); add(achCell(S.ach, i && i.ideal));
      add(S.est_pct == null ? OP.el('span', 'mute', '—') : OP.el('span', 'bv-chip ' + OP.stat(S.est_pct), OP.pct(S.est_pct)));
      if (semua) OPS3.forEach((o) => add(provCell(S.prov[o], o), 'op-pcc'));
      add(need(S.need_daily), 'opt'); add(OP.sp(S.wow), 'opt ' + OP.cls(S.wow)); add(OP.sp(S.mom), OP.cls(S.mom)); add(OP.pct(S.ar)); add(OP.num(S.qty), 'opt');
      if (semua) add('', 'opt'); add('', 'opt'); };
    const sgroups = terrGroups(d, (r) => r.territory);
    for (const [GT, grp] of sgroups) {
    for (const r of grp) {
      const tr = tb.insertRow(); tr.setAttribute('data-key', r.code + ',' + r.operator);
      const add = (x, c) => { const td = tr.insertCell(); if (c) td.className = c; if (x instanceof Node) td.append(x); else td.textContent = x; return td; };
      const nm = OP.el('div'); const sn = OP.el('span', 'bv-store', r.store); sn.title = r.store; nm.append(sn, OP.el('span', 'bv-tag', r.code + ' · ' + r.bu + (p.terr === 'SEMUA' ? ' · ' + r.territory : ''))); add(nm);
      add(r.tsh, 'l opt mute'); add(r.target ? OP.rp(r.target) : 'tanpa target', 'opt' + (r.target ? '' : ' mute')); add(OP.rp(r.mtd)); add(achCell(r.ach, i && i.ideal));
      add(r.est_pct == null ? OP.el('span', 'mute', '—') : OP.el('span', 'bv-chip ' + OP.stat(r.est_pct), OP.pct(r.est_pct)));
      if (semua) OPS3.forEach((o) => add(provCell(px.get(r.code + '|' + o), o), 'op-pcc'));
      add(need(r.need_daily), 'opt' + (r.need_daily != null && r.need_daily <= 0 ? ' ok' : '')); add(OP.sp(r.wow), 'opt ' + OP.cls(r.wow)); add(OP.sp(r.mom), OP.cls(r.mom)); add(OP.pct(r.ar)); add(OP.num(r.qty), 'opt');
      if (semua) { const mc = OP.el('span', 'bv-mixc'); const mini = OP.el('span', 'bv-mini');
        [['mix_indosat', 'Indosat'], ['mix_xl', 'XL Axiata'], ['mix_telkomsel', 'Telkomsel']].forEach(([f, o]) => { const q = document.createElement('i'); q.style.width = ((r[f] || 0) * 100) + '%'; q.style.background = OP.colors[o]; mini.append(q); });
        mc.append(mini); add(mc, 'opt'); }
      add(r.nosale_days ? r.nosale_days + ' hr' : '0', 'opt ' + (r.nosale_days >= 3 ? 'bad' : r.nosale_days >= 1 ? 'warn' : 'mute'));
    }
    if (GT != null) subLine(sumRow(grp, GT, GT));
    }
    if (GT_ALL(sgroups) && d.length) { const S = sumRow(d, 'Total ' + terrLabel() + ' (' + d.length + ' store)', p.terr); subLine(S); tb.lastChild.className = 'tot'; }
    el.append(t);
  });

  dash.draw('list', (el) => {
    const kind = el.dataset.kind; el.replaceChildren(); const p = P();
    const li = (n, s, vNode, title) => { const x = OP.el('li'); const sp = OP.el('span', 's', s); sp.title = title || s; x.append(OP.el('span', 'n', n), sp, vNode); el.append(x); };
    if (kind === 'promotor') {
      const r = OP.rows('promotor'); if (!r) return OP.wait(el, 'promotor');
      let d = r.filter((x) => x.territory === p.terr && x.operator === p.op).sort((a, b) => a.rank - b.rank);
      if (!d.length) { el.append(OP.el('li', 'bv-empty', 'Tidak ada ERO top 10 di TSH ini.')); return; }
      d.forEach((x) => li(String(x.rank), x.promotor, OP.span(OP.rp(x.rev), 'promotor', 'rev', OP.w({ territory: x.territory, operator: x.operator, rank: x.rank }), 'v'), x.promotor + ' · ' + x.store)); return;
    }
    const base = storeBase(); if (!base) return OP.wait(el, 'stores');
    let d = [];
    if (kind === 'top') d = base.filter((x) => x.est_pct != null).sort((a, b) => b.est_pct - a.est_pct).slice(0, 10);
    if (kind === 'bottom') d = base.filter((x) => x.est_pct != null).sort((a, b) => a.est_pct - b.est_pct).slice(0, 10);
    if (kind === 'nosale') d = base.filter((x) => x.nosale_days >= 1).sort((a, b) => b.nosale_days - a.nosale_days || a.mtd - b.mtd);
    if (!d.length) { el.append(OP.el('li', 'bv-empty', 'Tidak ada store.')); return; }
    d.forEach((x, k) => { const wh = OP.w({ code: x.code, operator: x.operator });
      if (kind === 'top' || kind === 'bottom') li(String(k + 1), x.store, OP.span(OP.pct(x.est_pct, 0), 'stores', 'est_pct', wh, 'v ' + OP.stat(x.est_pct)));
      if (kind === 'nosale') li(String(k + 1), x.store, OP.span(x.mtd <= 0 ? 'belum jual' : x.nosale_days + ' hari', 'stores', 'nosale_days', wh, 'v ' + (x.nosale_days >= 3 ? 'bad' : 'warn'))); });
  });

  // ---------- attach rate (weekly) ----------
  const weekRows = (level, name) => { const r = OP.rows('weekly'); if (!r) return null; const p = P(); return r.filter((x) => x.level === level && x.name === name && x.operator === p.op).sort((a, b) => a.week.localeCompare(b.week)); };
  const wkLabel = (s) => 'Mgg ' + OP.dshort(s);
  dash.draw('arspark', (el) => {
    el.replaceChildren(); const d = weekRows('territory', P().terr); if (!d || !d.length) return;
    const W = el.clientWidth || 160, H = 46, bw = (W - 4) / d.length, mx = d3.max(d, (x) => x.ar || 0) || 1;
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('height', H).attr('role', 'img').attr('aria-label', 'AR per minggu');
    const y = (v) => (H - 12) - (H - 14) * (v || 0) / mx;
    svg.selectAll('rect').data(d).join('rect').attr('x', (r, i) => 2 + i * bw + 2).attr('width', Math.max(2, bw - 4)).attr('y', (r) => y(r.ar)).attr('height', (r) => H - 12 - y(r.ar)).attr('rx', 2).style('fill', '#e0457b').attr('opacity', (r, i) => (i === d.length - 1 ? 0.5 : 1))
      .append('title').text((r) => 'Minggu ' + OP.dshort(r.week) + ': AR ' + OP.pct(r.ar) + ' (' + OP.num(r.qty) + '/' + OP.num(r.dev) + ')');
    svg.append('text').attr('x', 2).attr('y', H - 1).style('font-size', '9.5px').style('fill', 'var(--color-fg-muted)').text('AR per minggu · ' + OP.dshort(d[0].week) + '–' + OP.dshort(d[d.length - 1].week));
  });
  dash.draw('archart', (el) => {
    const r = OP.rows('weekly'); if (!r) return OP.wait(el, 'weekly');
    el.replaceChildren();
    const p = P(); const tshs = (tshRows() || []).map((x) => x.tsh);
    const series = tshs.map((n) => ({ name: n, d: r.filter((x) => x.level === 'tsh' && x.name === n && x.operator === p.op).sort((a, b) => a.week.localeCompare(b.week)) })).filter((s) => s.d.length);
    const tot = weekRows('territory', p.terr) || [];
    const weeks = [...new Set([...tot.map((x) => x.week), ...series.flatMap((s) => s.d.map((x) => x.week))])].sort();
    if (!weeks.length) { el.append(OP.el('div', 'bv-empty', 'Tidak ada data.')); return; }
    const W = el.clientWidth || 600, H = 240, m = { t: 12, r: 130, b: 24, l: 40 };
    const x = d3.scalePoint().domain(weeks).range([m.l, W - m.r]).padding(0.3);
    const y = d3.scaleLinear().domain([0, (d3.max([...tot, ...series.flatMap((s) => s.d)], (v) => v.ar || 0) || 0.1) * 1.12]).nice().range([H - m.b, m.t]);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Attach rate per minggu per TSH');
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat((v) => OP.pct(v, 0))).call((g) => g.select('.domain').remove());
    const wno = (s) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 3); const y = new Date(Date.UTC(d.getUTCFullYear(), 0, 4)); return 'W' + (1 + Math.round(((d - y) / 864e5 - 3 + (y.getUTCDay() + 6) % 7) / 7)); };
    const ev2 = x.step() < 34 ? 2 : 1;
    svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickFormat((s, k) => (k % ev2 === 0 ? wno(s) : '')).tickSize(0).tickPadding(6));
    const L = d3.line().x((v) => x(v.week)).y((v) => y(v.ar || 0));
    const labs = [];
    series.forEach((s, i) => { const col = OP.tshColors[i % OP.tshColors.length];
      svg.append('path').datum(s.d).attr('fill', 'none').style('stroke', col).attr('stroke-width', 2).attr('d', L);
      svg.append('g').selectAll('circle').data(s.d).join('circle').attr('cx', (v) => x(v.week)).attr('cy', (v) => y(v.ar || 0)).attr('r', 3).style('fill', col);
      const last = s.d[s.d.length - 1]; if (series.length <= 9) labs.push({ y: y(last.ar || 0) + 4, col, t: s.name.split(' ')[0] + ' ' + OP.pct(last.ar, 0) }); });
    if (tot.length) { svg.append('path').datum(tot).attr('fill', 'none').style('stroke', 'var(--color-fg)').attr('stroke-width', 2).attr('stroke-dasharray', '6 4').attr('d', L);
      const last = tot[tot.length - 1]; labs.push({ y: y(last.ar || 0) + 4, col: 'var(--color-fg)', t: 'Total ' + OP.pct(last.ar, 1), b: 1 }); }
    labs.sort((p, q) => p.y - q.y); for (let k = 1; k < labs.length; k++) labs[k].y = Math.max(labs[k].y, labs[k - 1].y + 15);
    const over = labs.length ? labs[labs.length - 1].y - (H - m.b - 6) : 0; if (over > 0) labs.forEach((l) => { l.y -= over; });
    labs.forEach((l) => svg.append('text').attr('x', W - m.r + 8).attr('y', l.y).style('fill', l.col).style('font-weight', l.b ? 700 : 600).style('font-size', '11px').text(l.t));
    const tip = OP.tip(el);
    svg.append('g').selectAll('rect').data(weeks).join('rect').attr('x', (w) => x(w) - x.step() / 2).attr('width', x.step()).attr('y', m.t).attr('height', H - m.t - m.b).attr('fill', 'transparent')
      .on('mousemove', (ev, w) => { const [px, py] = d3.pointer(ev, el); const t0 = tot.find((v) => v.week === w);
        OP.showTip(el, tip, px, py, wkLabel(w), [['Total', t0 ? OP.pct(t0.ar) + ' (' + OP.num(t0.qty) + '/' + OP.num(t0.dev) + ')' : '—'], ...series.map((s, i) => { const v = s.d.find((q) => q.week === w); return [s.name, v ? OP.pct(v.ar) : '—', OP.tshColors[i % OP.tshColors.length]]; })]); })
      .on('mouseleave', () => { tip.hidden = true; });
  });

  // ---------- provider x TSH vs threshold ----------
  const OPS3 = ['Indosat', 'XL Axiata', 'Telkomsel'];
  // hijau hanya jika % Ach MTD DAN estimasi sudah >= threshold; kuning = estimasi lolos tapi Ach MTD belum
  const passCls = (x, thr) => (!x || x.est_pct == null ? 'mute' : x.est_pct >= thr && (x.ach || 0) >= thr ? 'ok' : x.est_pct >= thr ? 'warn' : 'bad');
  OP.passCls = passCls;
  function needT(x, thr, i, o) { if (!x || !x.target) return OP.el('span', 'mute', '—'); const f = OP.focus(o, i); const dl = i ? Math.max(1, f ? f.left : i.days_left) : 1; const nt = (thr * x.target - x.mtd) / dl;
    if (nt <= 0) return OP.el('span', 'ok', 'lolos ✓'); const s = OP.el('span', x.avg7 != null && x.avg7 >= nt ? 'ok' : 'bad', OP.rp(nt)); s.title = 'Rata-rata 7 hari terakhir ' + OP.rp(x.avg7); return s; }
  dash.draw('provcards', (el) => {
    const r = OP.rows('tsh'), k = OP.rows('kpi'); if (!r || !k) return OP.wait(el, 'tsh');
    el.replaceChildren(); const p = P();
    for (const o of OPS3) {
      const thr = OP.thr[o]; const rows = r.filter((x) => inTerr(x) && x.operator === o && x.target > 0).map((x) => OP.fx(x, o, info()));
      const pass = rows.filter((x) => passCls(x, thr) === 'ok').length, ontrack = rows.filter((x) => (x.est_pct || 0) >= thr).length;
      const kk = OP.fx(k.find((x) => x.territory === p.terr && x.operator === o), o, info()); const pc = passCls(kk, thr);
      const card = OP.el('div', 'bv-card bv-ch'); card.style.setProperty('--chc', OP.colors[o]);
      const h = OP.el('div', 'bv-ch-h'); h.append(OP.el('b', null, o), OP.el('span', 'bv-chip ' + pc, 'threshold ' + OP.pct(thr, 0)));
      const bar = OP.el('div', 'bv-ch-bar'); const bi = document.createElement('i'); bi.style.width = Math.min(100, 100 * (kk ? kk.ach || 0 : 0) / 1.2) + '%'; const bu = document.createElement('u'); bu.style.left = (100 * thr / 1.2) + '%'; bar.append(bi, bu);
      const w = OP.w({ territory: p.terr, operator: o });
      const sub = OP.el('div', 'bv-sub'); sub.append('Ach MTD ', OP.span(kk ? OP.pct(kk.ach) : '—', 'kpi', 'ach', w, kk && kk.ach >= thr ? 'ok' : 'bad', 'b'), ' · Est ', OP.span(kk ? OP.pct(kk.est_pct) : '—', 'kpi', 'est_pct', w, pc, 'b'));
      const g = OP.el('div', 'bv-ch-ns'); g.append(OP.el('b', pass === rows.length ? 'ok' : 'bad', pass + ' / ' + rows.length), ' TSH lolos (Ach & Est ≥ ' + OP.pct(thr, 0) + ') · ' + ontrack + ' TSH estimasi ≥ ' + OP.pct(thr, 0));
      const inf = info(); const fo = OP.focus(o, inf); const dl = inf ? Math.max(1, fo ? fo.left : inf.days_left) : 1;
      const nd = OP.el('div', 'bv-ch-need');
      if (kk && kk.target) { const nt = (thr * kk.target - kk.mtd) / dl;
        nd.append(OP.el('span', 'mute', 'Butuh/hari ' + (fo ? fo.label : 'sampai closing') + ' untuk ' + OP.pct(thr, 0) + ' target'), OP.el('b', nt <= 0 ? 'ok' : (kk.avg7 >= nt ? 'ok' : 'bad'), nt <= 0 ? 'sudah lolos ✓' : OP.rp(nt)),
          OP.el('span', 'mute', 'rata-rata 7 hari terakhir ' + OP.rp(kk.avg7) + (nt > 0 ? (kk.avg7 >= nt ? ' — cukup' : ' — kurang ' + OP.rp(nt - kk.avg7) + '/hari') : ''))); }
      card.append(h, bar, sub, g, nd); el.append(card);
    }
  });
  dash.draw('provtable', (el) => {
    const r = OP.rows('tsh'), k = OP.rows('kpi'), i = info(); if (!r || !k) return OP.wait(el, 'tsh');
    el.replaceChildren(); const p = P();
    const names = [...new Set(r.filter((x) => inTerr(x) && x.operator === 'SEMUA').sort((a, b) => b.mtd - a.mtd).map((x) => x.tsh))];
    const t = OP.el('table', 'bv-tbl bv-prov'); t.setAttribute('data-source', 'tsh'); t.setAttribute('data-row-key', 'tsh,operator');
    const h1 = t.createTHead().insertRow(); const h2 = t.tHead.insertRow();
    const th0 = OP.el('th', null, 'TSH'); th0.rowSpan = 2; th0.setAttribute('data-field', 'tsh'); h1.append(th0);
    for (const o of OPS3) { const fo = OP.focus(o, i); const th = OP.el('th', 'grp', o + ' · threshold ' + OP.pct(OP.thr[o], 0) + (fo && fo.win ? ' · ' + fo.win : '') + (fo && fo.ef ? ' · est ' + fo.estL : '')); th.colSpan = 5; th.style.borderBottom = '3px solid ' + OP.colors[o]; th.style.textAlign = 'center'; h1.append(th);
      [['Target', 'target'], ['MTD', 'mtd'], ['% Ach', 'ach'], ['% Est' + (fo && fo.ef ? ' ' + fo.estL : ''), 'est_pct'], ['Butuh/hari', null]].forEach(([l, f]) => { const x = OP.el('th', f ? null : 'sep', l); if (f) x.setAttribute('data-field', f); h2.append(x); }); }
    const tb = t.createTBody();
    const cell = (tr, x, c) => { const td = tr.insertCell(); if (c) td.className = c; if (x instanceof Node) td.append(x); else td.textContent = x; return td; };
    const chipTxt = (pc) => (pc === 'ok' ? '✓ ' : pc === 'warn' ? '◔ ' : pc === 'bad' ? '✗ ' : '');
    const tshTerr = new Map(r.filter((x) => x.operator === 'SEMUA').map((x) => [x.tsh, x.territory]));
    const kLine = (tr, T, label) => { cell(tr, label);
      for (const o of OPS3) { const x = OP.fx(k.find((q) => q.territory === T && q.operator === o) || {}, o, i); const w = OP.w({ territory: T, operator: o }); const thr = OP.thr[o];
        cell(tr, OP.span(OP.rp(x.target), 'kpi', 'target', w)); cell(tr, OP.span(OP.rp(x.mtd), 'kpi', 'mtd', w)); cell(tr, OP.span(OP.pct(x.ach), 'kpi', 'ach', w, x.ach >= thr ? 'ok' : 'bad'));
        cell(tr, OP.span(OP.pct(x.est_pct), 'kpi', 'est_pct', w, passCls(x, thr))); cell(tr, needT(x, thr, i, o), 'sep'); } };
    for (const [T, grp] of terrGroups(names, (n) => tshTerr.get(n))) {
    for (const n of grp) {
      const tr = tb.insertRow(); cell(tr, OP.el('b', null, n));
      for (const o of OPS3) { const x = OP.fx(r.find((q) => q.tsh === n && q.operator === o), o, i); const thr = OP.thr[o];
        if (!x) { [0, 1, 2, 3, 4].forEach(() => cell(tr, '—', 'mute')); continue; }
        const w = OP.w({ tsh: n, operator: o }); const pc = passCls(x, thr);
        cell(tr, OP.span(OP.rp(x.target), 'tsh', 'target', w)); cell(tr, OP.span(OP.rp(x.mtd), 'tsh', 'mtd', w));
        cell(tr, OP.span(OP.pct(x.ach), 'tsh', 'ach', w, x.ach != null && x.ach >= thr ? 'ok' : 'bad'));
        const chip = OP.span(chipTxt(pc) + OP.pct(x.est_pct), 'tsh', 'est_pct', w, 'bv-chip ' + pc); if (pc === 'warn') chip.title = 'Estimasi lolos, tapi % Ach MTD belum ' + OP.pct(thr, 0);
        cell(tr, chip); cell(tr, needT(x, thr, i, o), 'sep'); }
    }
    if (T != null) { const tr = tb.insertRow(); tr.className = 'tot op-subtot'; kLine(tr, T, T); }
    }
    const tf = OP.el('tfoot'); const tr = OP.el('tr', 'tot tshtot'); tf.append(tr); kLine(tr, p.terr, 'Total ' + terrLabel());
    t.append(tf); el.append(t);
  });

  // ---------- channel ----------
  const chColors = { Erafone: '#e0457b', iBox: '#3b6fe0', Samsung: '#1f5fd1', Huawei: '#d6453b', 'XL Store': '#1f9d6b', Xiaomi: '#f08c2e', Honor: '#7c4ddb', Franchise: '#9aa5b8' };
  const chRows = () => { const r = OP.rows('channel'); if (!r) return null; const p = P(); return r.filter((x) => x.territory === p.terr && x.operator === p.op && (x.target > 0 || x.mtd !== 0)).sort((a, b) => b.mtd - a.mtd); };
  dash.draw('chcards', (el) => {
    const d = chRows(), i = info(); if (!d) return OP.wait(el, 'channel');
    el.replaceChildren();
    for (const x of d) {
      const w = OP.w({ territory: x.territory, operator: x.operator, channel: x.channel });
      const card = OP.el('div', 'bv-card bv-ch'); card.style.setProperty('--chc', chColors[x.channel] || '#5b6478');
      const h = OP.el('div', 'bv-ch-h'); h.append(OP.el('b', null, x.channel), OP.span(x.est_pct == null ? 'tanpa target' : 'Est ' + OP.pct(x.est_pct, 0), 'channel', 'est_pct', w, 'bv-chip ' + OP.stat(x.est_pct)));
      const sub = OP.el('div', 'bv-sub'); sub.append(OP.span(OP.rp(x.mtd), 'channel', 'mtd', w, null, 'b'), ' dari target ', OP.span(OP.rp(x.target), 'channel', 'target', w, null, 'b'));
      const bar = OP.el('div', 'bv-ch-bar'); const bi = document.createElement('i'); bi.style.width = Math.min(100, 100 * (x.ach || 0)) + '%'; bar.append(bi); if (i) { const u = document.createElement('u'); u.style.left = (100 * i.ideal) + '%'; bar.append(u); }
      const g = OP.el('div', 'bv-ch-g');
      const cellg = (lab, node) => { const dd = OP.el('div'); dd.append(OP.el('span', null, lab), node); g.append(dd); };
      cellg('% Ach', OP.span(OP.pct(x.ach), 'channel', 'ach', w, null, 'b')); cellg('Butuh/hari', OP.span(need(x.need_daily), 'channel', 'need_daily', w, null, 'b'));
      cellg('WoW', OP.span(OP.sp(x.wow), 'channel', 'wow', w, OP.cls(x.wow), 'b')); cellg('MoM', OP.span(OP.sp(x.mom), 'channel', 'mom', w, OP.cls(x.mom), 'b'));
      cellg('AR', OP.span(OP.pct(x.ar), 'channel', 'ar', w, null, 'b')); cellg('Store aktif', OP.el('b', null, x.active + ' / ' + x.stores));
      card.append(h, sub, bar, g); el.append(card);
    }
  });
  dash.draw('chtable', (el) => {
    const d = chRows(), i = info(); if (!d) return OP.wait(el, 'channel');
    el.replaceChildren();
    const t = OP.el('table', 'bv-tbl'); t.setAttribute('data-source', 'channel'); t.setAttribute('data-row-key', 'territory,operator,channel');
    const cols = [['Channel', 'channel', ''], ['Store', 'active', 'opt'], ['Target', 'target', ''], ['MTD', 'mtd', ''], ['% Ach', 'ach', ''], ['Estimasi', 'est', 'opt'], ['% Est', 'est_pct', ''], ['Butuh/hari', 'need_daily', 'opt'], ['WoW', 'wow', ''], ['MoM', 'mom', ''], ['AR', 'ar', ''], ['Unit', 'qty', 'opt']];
    const hr = t.createTHead().insertRow(); cols.forEach(([l, f, c]) => { const th = OP.el('th', c || null, l); th.setAttribute('data-field', f); hr.append(th); });
    const tb = t.createTBody();
    for (const x of d) { const tr = tb.insertRow(); tr.setAttribute('data-key', [x.territory, x.operator, x.channel].join(','));
      const add = (v, c) => { const td = tr.insertCell(); if (c) td.className = c; if (v instanceof Node) td.append(v); else td.textContent = v; return td; };
      const nm = OP.el('b', null, x.channel); nm.style.borderLeft = '4px solid ' + (chColors[x.channel] || '#5b6478'); nm.style.paddingLeft = '8px'; add(nm);
      add(x.active + '/' + x.stores, 'opt'); add(x.target ? OP.rp(x.target) : 'tanpa target', x.target ? '' : 'mute'); add(OP.rp(x.mtd)); add(achCell(x.ach, i && i.ideal));
      add(OP.rp(x.est), 'opt'); add(x.est_pct == null ? OP.el('span', 'mute', '—') : OP.el('span', 'bv-chip ' + OP.stat(x.est_pct), OP.pct(x.est_pct)));
      add(need(x.need_daily), 'opt'); add(OP.sp(x.wow), OP.cls(x.wow)); add(OP.sp(x.mom), OP.cls(x.mom)); add(OP.pct(x.ar)); add(OP.num(x.qty), 'opt'); }
    el.append(t);
  });

  // ---------- ERO productivity ----------
  const eroBase = (ero, p) => { const s = OP.sfx(p.op); return ero.filter((x) => (p.region === 'SEMUA' || x.territory === p.region) && (!p.tsh || x.tsh === p.tsh)).map((x) => ({ ...x, rev: x['rev_' + s], qty: x['qty_' + s], days: x['days_' + s], last: x['last_' + s], share: x['share_' + s], ar: x['ar_' + s], inc: x['inc_' + s] })); };
  function eroSum() {
    const r = OP.rows('ero'), i = info(); if (!r) return null; const d = eroBase(r, P()); const cut = i ? Date.parse(i.cutoff) : null;
    const sold = d.filter((x) => x.qty > 0); const idle7 = sold.filter((x) => x.last && cut && (cut - Date.parse(x.last)) / 864e5 >= 7);
    const totq = d3.sum(d, (x) => x.qty || 0), totd = d3.sum(d, (x) => x.dev || 0);
    return { ero: d.length, sold: sold.length, nosold: d.length - sold.length, avg_qty: d.length ? (totq / d.length).toFixed(1).replace('.', ',') : '—', idle7: idle7.length, ar: totd ? OP.pct(totq / totd) : '—', inc: OP.rp(d3.sum(d, (x) => x.inc || 0)) };
  }
  dash.draw('erokpi', (el) => { const s = eroSum(); if (!s) return OP.wait(el, 'ero'); const v = s[el.dataset.k]; el.textContent = typeof v === 'number' ? OP.num(v) : v; });
  // filter provider khusus Review ERO per store (sendiri, default Semua, tidak ikut filter Operator di atas)
  OP.st.eop = 'SEMUA';
  const eroP = () => ({ ...P(), op: OP.st.eop || 'SEMUA' });
  const eopMark = () => document.querySelectorAll('.op-iop[data-eop]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.eop === (OP.st.eop || 'SEMUA') ? 'true' : 'false'));
  document.querySelectorAll('.op-iop[data-eop]').forEach((b) => b.addEventListener('click', () => { OP.st.eop = b.dataset.eop; eopMark(); dash.draw('erorows'); dash.draw('erocount'); }));
  function eroList() {
    const r = OP.rows('ero'); if (!r) return null; const p = eroP(); const st = OP.st;
    let d = eroBase(r, p);
    if (st.eq) d = d.filter((x) => (x.ero + ' ' + x.store + ' ' + x.code).toLowerCase().includes(st.eq));
    const k = st.esort; return d.sort((a, b) => { const x = a[k], y = b[k]; if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * st.edir; });
  }
  // ERO per store: baris store (ringkasan) yang bisa dibuka untuk melihat ERO di dalamnya
  const daysAgo = (last, i) => (last && i ? Math.round((Date.parse(i.cutoff) - Date.parse(last)) / 864e5) : null);
  function eroStores() {
    const d = eroList(), i = info(); if (!d) return null; const m = new Map();
    d.forEach((x) => { let g = m.get(x.code); if (!g) { g = { code: x.code, store: x.store, tsh: x.tsh, territory: x.territory, es: [], dev: 0, qty: 0, rev: 0, inc: 0, sold: 0, idle: 0 }; m.set(x.code, g); }
      g.es.push(x); g.dev += x.dev || 0; g.qty += x.qty || 0; g.rev += x.rev || 0; g.inc += x.inc || 0; if (x.qty > 0) g.sold++;
      const ago = daysAgo(x.last, i); if (x.qty > 0 ? ago >= 3 : true) g.idle++; });
    const st = OP.st, k = { ero: 'store', store: 'store', tsh: 'tsh', dev: 'dev', qty: 'qty', ar: 'ar', rev: 'rev', idle: 'idle', inc: 'inc', n: 'n' }[st.esort] || 'rev';
    const gs = [...m.values()]; gs.forEach((g) => { g.ar = g.dev ? g.qty / g.dev : null; g.n = g.es.length; g.es.sort((a, b) => (b.rev || 0) - (a.rev || 0) || (b.qty || 0) - (a.qty || 0)); });
    return gs.sort((a, b) => { const x = a[k], y = b[k]; if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * st.edir; });
  }
  dash.draw('erocount', (el) => { const g = eroStores(); el.textContent = g ? g.length + ' store · ' + d3.sum(g, (x) => x.n) + ' ERO' : '—'; });
  dash.draw('erorows', (el) => {
    const gs = eroStores(), i = info(); if (!gs) return OP.wait(el, 'ero');
    eopMark(); el.replaceChildren(); const p = eroP(), st = OP.st, s = OP.sfx(p.op); st.eopen = st.eopen || new Set();
    const t = OP.el('table', 'bv-tbl op-erot'); t.setAttribute('data-source', 'ero'); t.setAttribute('data-row-key', 'code,ero');
    const cols = [['Store / ERO', 'store', ''], ['TSH · % store', 'tsh', 'l opt'], ['ERO jual · hari jual', 'n', 'opt'], ['HP/iPhone', 'dev', 'opt'], ['Unit operator', 'qty', ''], ['AR', 'ar', ''], ['Revenue', 'rev', ''], ['Idle ≥3 hr · terakhir jual', 'idle', ''], ['Insentif ERO', 'inc', '']];
    const hr = t.createTHead().insertRow(); const semua = p.op === 'SEMUA', px = semua ? provIdx() : null;
    cols.forEach(([l, sk, c]) => { const th = OP.el('th', ('sortable ' + c + (st.esort === sk ? ' sorted' : '')).trim(), l + (st.esort === sk ? (st.edir < 0 ? ' ↓' : ' ↑') : ''));
      th.addEventListener('click', () => { if (st.esort === sk) st.edir = -st.edir; else { st.esort = sk; st.edir = ['store', 'tsh'].includes(sk) ? 1 : -1; } dash.draw('erorows'); }); hr.append(th);
      if (sk === 'rev') { if (semua) OPS3.forEach((o) => { const h = provTh(o); h.lastChild.textContent = (o === 'XL Axiata' ? 'XL' : o) + ' ach · est / unit'; hr.append(h); }); else { const h = provTh(p.op); h.lastChild.textContent = 'Store ach · est'; hr.append(h); } } });
    const tb = t.createTBody(); let shown = 0; const kAll = OP.rows('kpi') || [];
    const eSub = (T, grp, label, cls) => { const tr = tb.insertRow(); tr.className = cls; const add = (row, v, c) => { const td = row.insertCell(); if (c) td.className = c; if (v instanceof Node) td.append(v); else td.textContent = v; return td; };
      const S = { n: d3.sum(grp, (x) => x.n), sold: d3.sum(grp, (x) => x.sold), dev: d3.sum(grp, (x) => x.dev), qty: d3.sum(grp, (x) => x.qty), rev: d3.sum(grp, (x) => x.rev), inc: d3.sum(grp, (x) => x.inc), idle: d3.sum(grp, (x) => x.idle) };
      add(tr, cls === 'tot' ? label + ' (' + grp.length + ' store)' : label); add(tr, '', 'l opt'); add(tr, S.sold + ' / ' + S.n, 'opt'); add(tr, OP.num(S.dev), 'opt'); add(tr, OP.el('b', null, OP.num(S.qty))); add(tr, OP.pct(S.dev ? S.qty / S.dev : null)); add(tr, OP.el('b', null, OP.rp(S.rev)));
      const kt = (o) => kAll.find((q) => q.territory === T && q.operator === o);
      if (semua) OPS3.forEach((o) => add(tr, provCell(kt(o), o), 'op-pcc')); else add(tr, provCell(kt(p.op), p.op), 'op-pcc');
      add(tr, S.idle ? S.idle + ' ERO' : '—', S.idle ? 'bad' : 'mute'); add(tr, OP.el('b', null, OP.rp(S.inc))); };
    const egroups = terrGroups(gs, (g) => g.territory);
    for (const [ET, egrp] of egroups) {
    for (const g of egrp) {
      const open = st.eall || !!st.eq || st.eopen.has(g.code);
      const tr = tb.insertRow(); tr.className = 'op-srow' + (open ? ' open' : ''); tr.setAttribute('data-key', g.code + ',');
      tr.tabIndex = 0; tr.setAttribute('aria-expanded', open ? 'true' : 'false');
      const tog = () => { if (st.eopen.has(g.code)) st.eopen.delete(g.code); else st.eopen.add(g.code); st.eall = false; dash.draw('erorows'); };
      tr.addEventListener('click', tog); tr.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tog(); } });
      const add = (row, v, c) => { const td = row.insertCell(); if (c) td.className = c; if (v instanceof Node) td.append(v); else td.textContent = v; return td; };
      const nm = OP.el('span', 'op-sn'); nm.append(OP.el('i', 'op-caret', open ? '▾' : '▸'), OP.el('span', 'bv-store', g.store)); nm.title = g.store; add(tr, nm);
      add(tr, g.tsh, 'l opt mute'); add(tr, g.sold + ' / ' + g.n, 'opt' + (g.sold < g.n ? ' warn' : '')); add(tr, OP.num(g.dev), 'opt');
      add(tr, OP.el('b', null, OP.num(g.qty))); add(tr, OP.pct(g.ar)); add(tr, OP.el('b', null, OP.rp(g.rev)));
      if (semua) OPS3.forEach((o) => add(tr, provCell(px.get(g.code + '|' + o), o), 'op-pcc'));
      else { const sx = (OP.rows('stores') || []).find((q) => q.code === g.code && q.operator === p.op); add(tr, provCell(sx, p.op), 'op-pcc'); }
      add(tr, g.idle ? g.idle + ' ERO' : '—', g.idle ? 'bad' : 'mute'); add(tr, OP.el('b', g.inc > 0 ? null : 'mute', OP.rp(g.inc)));
      if (!open) continue;
      for (const x of g.es) {
        if (++shown > 600) break;
        const r = tb.insertRow(); r.className = 'op-erow'; r.setAttribute('data-key', x.code + ',' + x.ero);
        add(r, OP.el('span', 'op-en', x.ero)); add(r, OP.pct(x.share, 0) + ' dari store', 'l opt mute'); add(r, OP.num(x.days) + ' hari', 'opt mute');
        add(r, OP.num(x.dev), 'opt'); add(r, OP.num(x.qty), x.qty > 0 ? '' : 'bad'); add(r, OP.pct(x.ar)); add(r, OP.rp(x.rev));
        if (semua) OPS3.forEach((o) => { const q = x['qty_' + OP.sfx(o)] || 0; add(r, q ? OP.num(q) + ' unit' : '—', 'op-pcc mute'); });
        else add(r, OP.pct(x.share, 0) + ' kontribusi', 'op-pcc mute');
        const ago = daysAgo(x.last, i);
        add(r, x.last ? OP.dshort(x.last) + (ago ? ' · ' + ago + ' hr' : ' · hari ini') : 'belum jual', x.last ? (ago >= 7 ? 'bad' : ago >= 3 ? 'warn' : '') : 'bad');
        add(r, OP.el('b', x.inc > 0 ? null : 'mute', x.inc ? OP.rp(x.inc) : 'Rp 0'));
      }
    }
    if (ET != null) eSub(ET, egrp, ET, 'tot op-subtot');
    }
    if (GT_ALL(egroups) && gs.length) eSub(p.terr, gs, 'Total ' + terrLabel(), 'tot');
    el.append(t);
    if (!gs.length) el.append(OP.el('p', 'bv-empty', 'Tidak ada ERO yang cocok.'));
    dash.draw('erotsh');
  });

  // Produktivitas ERO per area TSH: ringkasan tabel store di atas (ikut filter provider, territory, TSH & cari)
  OP.st.etsort = 'rev'; OP.st.etdir = -1;
  dash.draw('erotsh', (el) => {
    const gs = eroStores(); if (!gs) return OP.wait(el, 'ero');
    el.replaceChildren(); const p = eroP(), st = OP.st, semua = p.op === 'SEMUA', tR = OP.rows('tsh') || [], kAll = OP.rows('kpi') || [];
    const sum = (grp, k) => d3.sum(grp, (x) => x[k] || 0);
    const agg = (grp) => { const S = { st: grp.length, n: sum(grp, 'n'), sold: sum(grp, 'sold'), dev: sum(grp, 'dev'), qty: sum(grp, 'qty'), rev: sum(grp, 'rev'), inc: sum(grp, 'inc'), idle: sum(grp, 'idle') }; S.ar = S.dev ? S.qty / S.dev : null; return S; };
    const m = new Map(); gs.forEach((g) => { const k = g.territory + '|' + g.tsh; if (!m.has(k)) m.set(k, { tsh: g.tsh, territory: g.territory, gs: [] }); m.get(k).gs.push(g); });
    const rows = [...m.values()].map((r) => Object.assign(r, agg(r.gs)));
    const k = st.etsort; rows.sort((a, b) => { const x = a[k], y = b[k]; if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * st.etdir; });
    const t = OP.el('table', 'bv-tbl op-erot op-erotsh'); t.setAttribute('data-source', 'ero'); t.setAttribute('data-row-key', 'territory,tsh');
    const cols = [['TSH', 'tsh', ''], ['Store', 'st', 'opt'], ['ERO jual / ERO', 'n', 'opt'], ['HP/iPhone', 'dev', 'opt'], ['Unit operator', 'qty', ''], ['AR', 'ar', ''], ['Revenue', 'rev', ''], ['Idle ≥3 hr', 'idle', ''], ['Insentif ERO', 'inc', '']];
    const hr = t.createTHead().insertRow();
    cols.forEach(([l, sk, c]) => { const th = OP.el('th', ('sortable ' + c + (k === sk ? ' sorted' : '')).trim(), l + (k === sk ? (st.etdir < 0 ? ' ↓' : ' ↑') : '')); th.tabIndex = 0; th.setAttribute('role', 'button');
      const go = () => { if (st.etsort === sk) st.etdir = -st.etdir; else { st.etsort = sk; st.etdir = sk === 'tsh' ? 1 : -1; } dash.draw('erotsh'); };
      th.addEventListener('click', go); th.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); hr.append(th);
      if (sk === 'rev') (semua ? OPS3 : [p.op]).forEach((o) => { const h = provTh(o); if (!semua) h.lastChild.textContent = 'TSH ach · est'; hr.append(h); }); });
    const tb = t.createTBody();
    const line = (S, label, cls, prov) => { const tr = tb.insertRow(); if (cls) tr.className = cls; tr.setAttribute('data-key', (S.territory || '') + ',' + (S.tsh || label));
      const add = (v, c) => { const td = tr.insertCell(); if (c) td.className = c; if (v instanceof Node) td.append(v); else td.textContent = v; return td; };
      add(cls ? label : OP.el('b', null, label)); add(OP.num(S.st), 'opt'); add(S.sold + ' / ' + S.n, 'opt' + (!cls && S.sold < S.n ? ' warn' : '')); add(OP.num(S.dev), 'opt');
      add(OP.el('b', null, OP.num(S.qty))); add(OP.pct(S.ar)); add(OP.el('b', null, OP.rp(S.rev)));
      (semua ? OPS3 : [p.op]).forEach((o) => add(provCell(prov(o), o), 'op-pcc'));
      add(S.idle ? S.idle + ' ERO' : '—', S.idle ? 'bad' : 'mute'); add(OP.el('b', S.inc > 0 ? null : 'mute', OP.rp(S.inc))); };
    const kt = (T) => (o) => kAll.find((q) => q.territory === T && q.operator === o);
    const groups = terrGroups(rows, (r) => r.territory);
    for (const [T, grp] of groups) {
      grp.forEach((r) => line(r, r.tsh, '', (o) => tR.find((q) => q.tsh === r.tsh && q.territory === r.territory && q.operator === o)));
      if (T != null) line(agg(grp.flatMap((r) => r.gs)), T, 'tot op-subtot', kt(T));
    }
    // total juga saat satu territory dipilih, karena ringkasan per TSH tanpa total kurang berguna
    if (rows.length > 1) line(agg(gs), 'Total ' + terrLabel() + ' (' + rows.length + ' TSH)', 'tot', kt(p.terr));
    el.append(t);
    if (!rows.length) el.append(OP.el('p', 'bv-empty', 'Tidak ada ERO yang cocok.'));
  });


  // Penjualan operator per ERO: qty & value hari data terakhir (atau MTD) + AR 2 bulan lalu, bulan lalu, bulan ini MTD
  // Status (aturan user 27 Des): IMPROVE (hijau) kalau AR bulan ini MTD > AR bulan lalu, selain itu GAGAL (merah); '—' kalau data bulan lalu belum ada.
  OP.st.sop = null; OP.st.smode = 'day';
  const MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const monS = (ym) => MONS[+String(ym).slice(5, 7) - 1] || ym;
  const saleP = () => { const p = P(); return { ...p, op: OP.st.sop || p.op }; };
  const sopMark = () => { const op = saleP().op; document.querySelectorAll('.op-iop[data-sop]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sop === op ? 'true' : 'false'));
    document.querySelectorAll('.op-iop[data-smode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.smode === OP.st.smode ? 'true' : 'false')); };
  const sRedraw = () => { sopMark(); dash.draw('erosale'); dash.draw('erossub'); };
  document.querySelectorAll('.op-iop[data-sop]').forEach((b) => b.addEventListener('click', () => { OP.st.sop = b.dataset.sop; sRedraw(); }));
  document.querySelectorAll('.op-iop[data-smode]').forEach((b) => b.addEventListener('click', () => { OP.st.smode = b.dataset.smode; sRedraw(); }));
  document.querySelectorAll('#f-op').forEach((s) => s.addEventListener('change', () => { OP.st.sop = null; }));
  const saleMonths = (i) => { const pm = (i && i.ero_pm) || {}; return [['pm2', pm.pm2], ['pm1', pm.pm1]].map(([k, v]) => ({ k, month: v ? v.month : null, have: !!(v && v.days), stores: v && v.stores ? new Set(v.stores) : null })); };
  const saleStatus = (cur, prev, have) => (!have ? null : (cur || 0) > (prev || 0) ? 'IMPROVE' : 'GAGAL');
  dash.draw('erossub', (el) => { const i = info(); if (!i) { el.textContent = '—'; return; } sopMark();
    const ms = saleMonths(i), miss = ms.filter((m) => !m.have).map((m) => monS(m.month)), day = i.ero_day || i.cutoff, op = saleP().op;
    el.textContent = (OP.st.smode === 'day' ? 'qty & value tanggal ' + OP.dshort(day) : 'qty & value MTD s/d ' + OP.dshort(i.cutoff)) + ' · ' + (op === 'SEMUA' ? 'semua provider' : op) + ' · urut value'
      + (miss.length ? ' · AR ' + miss.join(' & ') + ' per ERO belum ada datanya' : ' · status: AR ' + monS(i.month) + ' MTD vs ' + monS(ms[1].month) + (ms[1].stores ? ' (data ' + monS(ms[1].month) + ' baru ' + ms[1].stores.size + ' store)' : '')) + (i.inc_avg ? ' · insentif paket tanpa skema = rata-rata ERO' : '') + ' · est. insentif akhir bulan = insentif MTD ÷ ' + i.day + ' hari × ' + i.days_in_month + ' hari'; });
  dash.draw('erosale', (el) => {
    sopMark(); const r = OP.rows('ero'), i = info(); if (!r || !i) return OP.wait(el, 'ero');
    const p = saleP(), s = OP.sfx(p.op), day = OP.st.smode === 'day', pre = day ? 'd_' : '', ms = saleMonths(i), cm = monS(i.month);
    if (day && !r.some((x) => 'd_dev' in x)) { el.replaceChildren(OP.el('p', 'bv-empty', 'Data harian per ERO ikut terisi di update data berikutnya. Pilih MTD untuk sementara.')); return; }
    const d = r.filter((x) => (p.region === 'SEMUA' || x.territory === p.region) && (!p.tsh || x.tsh === p.tsh)).map((x) => {
      const o = { ero: x.ero, code: x.code, store: x.store, territory: x.territory, dev: x[pre + 'dev'] || 0, isat: x[pre + 'qty_isat'] || 0, tsel: x[pre + 'qty_tsel'] || 0, xl: x[pre + 'qty_xl'] || 0, qty: x[pre + 'qty_' + s] || 0, val: x[pre + 'rev_' + s] || 0,
        cq: x['qty_' + s] || 0, cd: x.dev || 0, inc: x['inc_' + s] || 0, last: x['last_' + s] || null };
      // AR bulan lalu hanya untuk store yang ada di file bulan itu (file bisa hanya sebagian area)
      ms.forEach((m) => { o[m.k + 'q'] = x[m.k + '_qty_' + s] || 0; o[m.k + 'd'] = x[m.k + '_dev'] || 0; o[m.k + 'c'] = m.have && (!m.stores || m.stores.has(x.code)) && !!(o[m.k + 'q'] || o[m.k + 'd']); }); return o; })
      .sort((a, b) => b.val - a.val || b.qty - a.qty || (b.cd ? b.cq / b.cd : 0) - (a.cd ? a.cq / a.cd : 0) || a.ero.localeCompare(b.ero));
    // badge #1–#3 untuk AR bulan ini tertinggi di tampilan ini; urutan baris tetap menurut value
    const arRank = new Map(d.filter((x) => x.cd > 0).sort((a, b) => b.cq / b.cd - a.cq / a.cd || b.cq - a.cq).slice(0, 3).map((x, k) => [x, k + 1]));
    el.replaceChildren();
    const t = OP.el('table', 'bv-tbl op-erost'); t.setAttribute('data-source', 'ero'); t.setAttribute('data-row-key', 'code,ero');
    const hr = t.createTHead().insertRow();
    [['#', ''], ['ERO · ' + (day ? OP.dshort(i.ero_day || i.cutoff) : 'MTD'), 'l'], ['HP/iPhone', ''], ['ISAT', 'op-hi'], ['TSEL', 'op-ht'], ['XL', 'op-hx'], ['Qty', ''], ['Value', ''], ['Jualan', ''],
      ...ms.map((m) => ['AR ' + monS(m.month), '']), ['AR ' + cm + ' MTD', ''], ['Status', ''], ['Est. Insentif', '']].forEach(([l, c]) => hr.append(OP.el('th', c || null, l)));
    // est. insentif = insentif MTD / hari berjalan x hari sebulan (user 2 Jan: "Pake kolom est. Insentif itu aja")
    const pf = i.day ? i.days_in_month / i.day : 1;
    const tb = t.createTBody(); const arOf = (q, dv) => (dv ? q / dv : q ? null : 0);
    const line = (x, rank, label, cls) => { const tr = tb.insertRow(); if (cls) tr.className = cls; tr.setAttribute('data-key', x.code ? x.code + ',' + x.ero : ',' + label);
      const add = (v, c) => { const td = tr.insertCell(); if (c) td.className = c; if (v instanceof Node) td.append(v); else td.textContent = v; return td; };
      add(rank == null ? '' : String(rank), 'mute');
      if (cls) add(label, 'l'); else { const nm = OP.el('div'); const sn = OP.el('span', 'bv-store', x.ero); sn.title = x.ero; nm.append(sn, OP.el('span', 'bv-tag', x.store)); add(nm, 'l'); }
      add(OP.num(x.dev)); [['isat', 'op-ci'], ['tsel', 'op-ct'], ['xl', 'op-cx']].forEach(([f, c]) => add(x[f] ? OP.num(x[f]) : '0', c + (x[f] ? '' : ' mute')));
      add(OP.el('b', x.qty ? null : 'mute', OP.num(x.qty))); add(x.val ? OP.el('b', null, OP.rp(x.val)) : '—', x.val ? '' : 'mute');
      // Jualan (aturan user 27 Des): Aktif hanya kalau jual operator di tanggal data terakhir; 1 hari tanpa warna, 2–4 hari oranye, >4 hari merah
      if (cls) add(x.act + '/' + x.n + ' aktif', 'mute');
      else { const ago = x.last ? Math.round((Date.parse(i.cutoff) - Date.parse(x.last)) / 864e5) : null;
        add(ago != null && ago <= 0 ? OP.el('span', 'op-idb ok', 'Aktif') : ago === 1 ? '1 hari' : OP.el('span', 'op-idb ' + (ago == null || ago > 4 ? 'bad' : 'warn'), ago == null ? 'belum jual' : ago + ' hari')); }
      ms.forEach((m) => add(x[m.k + 'c'] ? OP.pct(arOf(x[m.k + 'q'], x[m.k + 'd']), 0) : '—', 'mute'));
      const cur = arOf(x.cq, x.cd); const arc = OP.el('b', null, OP.pct(cur, 0)); const rk = !cls && arRank.get(x);
      if (rk) { const w = OP.el('span'); w.append(arc, ' ', OP.el('span', 'op-arb op-arb' + rk, '#' + rk)); w.title = 'AR tertinggi ke-' + rk; add(w); } else add(arc);
      const pm1 = ms[1]; const stv = saleStatus(cur, arOf(x.pm1q, x.pm1d), x.pm1c);
      add(stv || '—', stv ? (stv === 'IMPROVE' ? 'op-st-ok' : 'op-st-bad') : 'mute');
      add(OP.el('b', x.inc > 0 ? null : 'mute', OP.rp(x.inc * pf))); };
    const tot = (grp) => { const S = {}; ['dev', 'isat', 'tsel', 'xl', 'qty', 'val', 'cq', 'cd', 'pm1q', 'pm1d', 'pm2q', 'pm2d', 'inc'].forEach((f) => { S[f] = d3.sum(grp, (x) => x[f] || 0); });
      S.pm1c = grp.every((x) => x.pm1c); S.pm2c = grp.every((x) => x.pm2c); S.n = grp.length; S.act = grp.filter((x) => x.last && Math.round((Date.parse(i.cutoff) - Date.parse(x.last)) / 864e5) <= 0).length; return S; };
    const groups = terrGroups(d, (x) => x.territory);
    for (const [T, grp] of groups) { grp.forEach((x, k) => line(x, k + 1)); if (T != null) line(tot(grp), null, T, 'tot op-subtot'); }
    if (d.length) line(tot(d), null, 'Total ' + terrLabel() + ' (' + d.length + ' ERO)', 'tot');
    el.append(t);
    if (!d.length) el.append(OP.el('p', 'bv-empty', 'Tidak ada ERO di filter ini.'));
  });

  // AR operator per store: bulan-bulan lalu (dari SLS-007 di ledger) vs bulan ini MTD; hanya store yang punya data bulan lalu (permintaan user 30 Des)
  const arsRows = () => { const d = storeBase(); return d && d.filter((x) => 'pm1_dev' in x || 'pm2_dev' in x); };
  dash.draw('arssub', (el) => { const d = arsRows(), i = info(); if (!d || !i) { el.textContent = '—'; return; } const ms = saleMonths(i);
    el.textContent = d.length + ' store · ' + (P().op === 'SEMUA' ? 'semua provider' : P().op) + ' · AR = qty operator ÷ unit HP/iPhone · status: AR ' + monS(i.month) + ' MTD vs ' + monS(ms[1].month) + ' · data s/d ' + OP.dshort(i.cutoff); });
  dash.draw('arstore', (el) => {
    const d = arsRows(), i = info(); if (!d || !i) return OP.wait(el, 'stores');
    const ms = saleMonths(i), arOf = (q, dv) => (dv ? q / dv : null);
    const rows = d.map((x) => ({ code: x.code, store: x.store, tsh: x.tsh, territory: x.territory, dev: x.dev || 0, qty: x.qty || 0, pm2q: x.pm2_qty || 0, pm2d: x.pm2_dev || 0, pm1q: x.pm1_qty || 0, pm1d: x.pm1_dev || 0 }))
      .sort((a, b) => (arOf(b.qty, b.dev) || 0) - (arOf(a.qty, a.dev) || 0) || a.store.localeCompare(b.store));
    el.replaceChildren();
    const t = OP.el('table', 'bv-tbl op-erost'); t.setAttribute('data-source', 'stores'); t.setAttribute('data-row-key', 'code');
    const hr = t.createTHead().insertRow();
    [['#', ''], ['Store', 'l'], ['HP/iPhone MTD', ''], ['Qty operator MTD', ''], ...ms.map((m) => ['AR ' + monS(m.month), '']), ['AR ' + monS(i.month) + ' MTD', ''], ['Status', '']].forEach(([l, c]) => hr.append(OP.el('th', c || null, l)));
    const tb = t.createTBody();
    const line = (x, rank, label, cls) => { const tr = tb.insertRow(); if (cls) tr.className = cls; tr.setAttribute('data-key', x.code || ',' + label);
      const add = (v, c) => { const td = tr.insertCell(); if (c) td.className = c; if (v instanceof Node) td.append(v); else td.textContent = v; return td; };
      add(rank == null ? '' : String(rank), 'mute');
      if (cls) add(label, 'l'); else { const nm = OP.el('div'); const sn = OP.el('span', 'bv-store', x.store); sn.title = x.code + ' ' + x.store; nm.append(sn, OP.el('span', 'bv-tag', x.code + ' · ' + x.tsh)); add(nm, 'l'); }
      add(OP.num(x.dev)); add(OP.el('b', null, OP.num(x.qty)));
      ms.forEach((m) => add(x[m.k + 'd'] ? OP.pct(arOf(x[m.k + 'q'], x[m.k + 'd']), 1) : '—', 'mute'));
      const cur = arOf(x.qty, x.dev); add(OP.el('b', null, OP.pct(cur, 1)));
      const stv = x.pm1d ? saleStatus(cur, arOf(x.pm1q, x.pm1d), true) : null;
      add(stv || '—', stv ? (stv === 'IMPROVE' ? 'op-st-ok' : 'op-st-bad') : 'mute'); };
    const tot = (grp) => { const S = {}; ['dev', 'qty', 'pm1q', 'pm1d', 'pm2q', 'pm2d'].forEach((f) => { S[f] = d3.sum(grp, (x) => x[f] || 0); }); return S; };
    for (const [T, grp] of terrGroups(rows, (x) => x.territory)) { grp.forEach((x, k) => line(x, k + 1)); if (T != null) line(tot(grp), null, T, 'tot op-subtot'); }
    if (rows.length) line(tot(rows), null, 'Total ' + terrLabel() + ' (' + rows.length + ' store)', 'tot');
    el.append(t);
    if (!rows.length) el.append(OP.el('p', 'bv-empty', 'Data AR bulan lalu per store baru ada untuk 11 store TSH Ade. Pilih TSH Ade atau territory Bali Nusra.'));
  });

  // ERO yang belum jual operator >= 3 hari (2 hari masih wajar: 1 hari off + 1 hari)
  OP.eroIdleList = (ero, p, i, tshOnly) => { const s = OP.sfx(p.op), cut = Date.parse(i.cutoff);
    return ero.filter((x) => (p.region === 'SEMUA' || x.territory === p.region) && (!(tshOnly || p.tsh) || x.tsh === (tshOnly || p.tsh)))
      .map((x) => { const last = x['last_' + s], qty = x['qty_' + s] || 0; const ago = last ? Math.round((cut - Date.parse(last)) / 864e5) : null;
        return { ero: x.ero, code: x.code, store: x.store, tsh: x.tsh, territory: x.territory, last, qty, dev: x.dev || 0, ago, never: !last, sort: last ? ago : 999 }; })
      .filter((x) => x.never || x.ago >= 3).sort((a, b) => b.sort - a.sort || b.dev - a.dev || a.store.localeCompare(b.store)); };
  // filter provider khusus panel ini: null = ikut filter Operator di atas
  OP.st.iop = null; OP.st.isort = null; OP.st.idir = -1; const OPN = { Indosat: 'Indosat', 'XL Axiata': 'XL', Telkomsel: 'Telkomsel' };
  const idleP = () => { const p = P(); return { ...p, op: OP.st.iop || p.op }; };
  const iopMark = () => { const op = idleP().op; document.querySelectorAll('.op-iop[data-iop]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.iop === op ? 'true' : 'false')); };
  document.querySelectorAll('.op-iop[data-iop]').forEach((b) => b.addEventListener('click', () => { OP.st.iop = b.dataset.iop; iopMark(); dash.draw('eroidle'); dash.draw('idlesub'); }));
  document.querySelectorAll('#f-op').forEach((s) => s.addEventListener('change', () => { OP.st.iop = null; }));
  dash.draw('idlesub', (el) => { const r = OP.rows('ero'), i = info(); if (!r || !i) { el.textContent = '—'; return; }
    const ip = idleP(); const d = OP.eroIdleList(r, ip, i); const nv = d.filter((x) => x.never).length;
    el.textContent = d.length + ' ERO · ' + nv + ' belum jual ' + (ip.op === 'SEMUA' ? 'operator' : ip.op) + ' bulan ini · data s/d ' + OP.dshort(i.cutoff) + ' · 1–2 hari masih wajar (off)'; });
  dash.draw('eroidle', (el) => {
    iopMark();
    const r = OP.rows('ero'), i = info(); if (!r || !i) return OP.wait(el, 'ero'); const ip = idleP(); const d = OP.eroIdleList(r, ip, i); el.replaceChildren();
    if (!d.length) { el.append(OP.el('p', 'bv-empty', 'Semua ERO jualan dalam 2 hari terakhir — bagus!')); return; }
    const t = OP.el('table', 'bv-tbl op-idlet'); t.setAttribute('data-source', 'ero'); t.setAttribute('data-row-key', 'code,ero');
    const st = OP.st, sk = st.isort;
    if (sk) { const val = (x) => sk === 'ago' ? (x.never ? 999 : x.ago) : sk === 'last' ? (x.last || '') : x[sk];
      d.sort((a, b) => { const x = val(a), y = val(b); return (typeof x === 'string' ? x.localeCompare(y) : x - y) * st.idir || a.store.localeCompare(b.store) || a.ero.localeCompare(b.ero); }); }
    const hr = t.createTHead().insertRow(); [['ERO', 'ero', ''], ['Tidak jual', 'ago', ''], ['Store', 'store', 'l'], ['TSH', 'tsh', 'l opt'], ['Terakhir jual' + (ip.op === 'SEMUA' ? '' : ' ' + OPN[ip.op]), 'last', ''], ['Unit ' + (ip.op === 'SEMUA' ? 'operator' : OPN[ip.op]) + ' MTD', 'qty', 'opt'], ['HP/iPhone MTD', 'dev', 'opt']].forEach(([l, k, c]) => {
      const th = OP.el('th', ('sortable ' + c + (sk === k ? ' sorted' : '')).trim(), l + (sk === k ? (st.idir < 0 ? ' ↓' : ' ↑') : '')); th.tabIndex = 0; th.setAttribute('role', 'button'); th.title = 'Klik untuk mengurutkan';
      const go = () => { if (st.isort === k) st.idir = -st.idir; else { st.isort = k; st.idir = ['ero', 'store', 'tsh'].includes(k) ? 1 : -1; } dash.draw('eroidle'); };
      th.addEventListener('click', go); th.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); hr.append(th); });
    const tb = t.createTBody();
    const igroups = terrGroups(d, (x) => x.territory);
    igroups.forEach(([IT, igrp]) => { igrp.forEach((x) => { const tr = tb.insertRow(); tr.setAttribute('data-key', x.code + ',' + x.ero);
      const add = (v, c) => { const td = tr.insertCell(); if (c) td.className = c; if (v instanceof Node) td.append(v); else td.textContent = v; return td; };
      add(OP.el('b', null, x.ero)); add(OP.el('span', 'op-idb ' + (x.never || x.ago >= 7 ? 'bad' : 'warn'), x.never ? 'belum jual bln ini' : x.ago + ' hari'));
      const sn = OP.el('span', 'bv-store', x.store); sn.title = x.store; add(sn, 'l'); add(x.tsh, 'l opt mute');
      add(x.last ? OP.dshort(x.last) : '—', x.last ? '' : 'mute');
      add(OP.num(x.qty), 'opt'); add(OP.num(x.dev), 'opt mute'); });
      if (IT != null) { const tr = tb.insertRow(); tr.className = 'tot op-subtot'; const nv = igrp.filter((x) => x.never).length;
        const c0 = tr.insertCell(); c0.textContent = IT; const c1 = tr.insertCell(); c1.textContent = igrp.length + ' ERO · ' + nv + ' belum jual'; tr.insertCell().className = 'l'; tr.insertCell().className = 'l opt'; tr.insertCell();
        const c5 = tr.insertCell(); c5.className = 'opt'; c5.textContent = OP.num(d3.sum(igrp, (x) => x.qty)); const c6 = tr.insertCell(); c6.className = 'opt'; c6.textContent = OP.num(d3.sum(igrp, (x) => x.dev)); } });
    el.append(t);
  });

  // ---------- tenor per provider per TSH (qty) ----------
  const TEN = ['1 Bulan', '3 Bulan', '6 Bulan', '12 Bulan', '24 Bulan'];
  const TENC = { '1 Bulan': '#7fd1c7', '3 Bulan': '#2f9fd6', '6 Bulan': '#3b6fe0', '12 Bulan': '#7c4ddb', '24 Bulan': '#e0457b' };
  OP.TEN = TEN; OP.TENC = TENC;
  function tenGroups() {
    const r = OP.rows('tenor'), ts = OP.rows('tsh'); if (!r || !ts) return null; const p = P();
    const order = [...new Set(ts.filter((x) => inTerr(x) && x.operator === 'SEMUA').sort((a, b) => b.mtd - a.mtd).map((x) => x.tsh))];
    const ops = p.op === 'SEMUA' ? OPS3 : [p.op];
    return ops.map((o) => { const mk = (name, rows) => { const d = TEN.map((tn) => d3.sum(rows.filter((x) => x.tenor === tn), (x) => Math.max(0, x.qty || 0))); return { name, d, q: d3.sum(d) }; };
      const rows = r.filter((x) => x.operator === o && inTerr(x));
      return { o, total: mk('Total ' + terrLabel(), rows), tsh: order.length === 1 ? [] : order.map((n) => mk(n, rows.filter((x) => x.tsh === n))) }; });
  }
  OP.tenGroups = tenGroups;
  dash.draw('tenorbars', (el) => {
    const gs = tenGroups(); if (!gs) return OP.wait(el, 'tenor');
    el.replaceChildren();
    for (const g of gs) {
      const col = OP.el('div', 'col'); const hd = OP.el('div', 'hd'); const nm = OP.el('b', null, g.o); nm.style.color = g.o === 'Indosat' ? '#b88a00' : OP.colors[g.o]; hd.append(nm, OP.el('span', 'mute', OP.num(g.total.q) + ' unit 1–24 bln')); hd.style.borderBottomColor = OP.colors[g.o]; col.append(hd);
      [g.total, ...g.tsh].forEach((rw, k) => {
        const row = OP.el('div', 'row' + (k === 0 ? ' tot' : '')); const lab = OP.el('span', 'l'); lab.append(OP.el('b', null, rw.name), OP.el('em', null, OP.num(rw.q) + ' unit')); const bar = OP.el('div', 'bar');
        if (!rw.q) bar.append(OP.el('span', 'mute nz', 'belum ada'));
        rw.d.forEach((v, j) => { if (!(v > 0)) return; const sh = v / rw.q; const s = OP.el('i', null, sh >= 0.12 ? OP.pct(sh, 0) : ''); s.style.flex = String(sh); s.style.background = TENC[TEN[j]]; s.title = rw.name + ' · ' + g.o + ' · ' + TEN[j] + ': ' + OP.num(v) + ' unit (' + OP.pct(sh) + ')'; bar.append(s); });
        row.append(lab, bar); col.append(row); });
      el.append(col);
    }
    const leg = OP.el('div', 'leg'); TEN.forEach((t) => { const s = OP.el('span'); const i = OP.el('i'); i.style.background = TENC[t]; s.append(i, t); leg.append(s); }); el.append(leg);
  });
  dash.draw('tenortable', (el) => {
    const gs = tenGroups(); if (!gs) return OP.wait(el, 'tenor');
    el.replaceChildren(); const p = P();
    const t = OP.el('table', 'bv-tbl'); t.setAttribute('data-source', 'tenor'); t.setAttribute('data-row-key', 'tsh,operator');
    const hr = t.createTHead().insertRow(); [['TSH', 'tsh'], ['Provider', 'operator'], ...TEN.map((x) => [x, 'qty']), ['Total unit', null]].forEach(([l, f]) => { const th = OP.el('th', null, l); if (f) th.setAttribute('data-field', f); hr.append(th); });
    const tb = t.createTBody();
    const tsR = OP.rows('tsh') || []; const tshTerr = new Map(tsR.filter((x) => x.operator === 'SEMUA').map((x) => [x.tsh, x.territory]));
    const withSub = (g) => { const out = []; terrGroups(g.tsh, (rw) => tshTerr.get(rw.name)).forEach(([T, grp]) => { out.push(...grp);
      if (T != null) { const d = TEN.map((_, j) => d3.sum(grp, (x) => x.d[j])); out.push({ name: T, d, q: d3.sum(d), sub: true }); } }); return out; };
    gs.forEach((g, gi) => { [...withSub(g), g.total].forEach((rw) => { const tot = rw === g.total || rw.sub; const tr = tb.insertRow(); if (tot) tr.className = rw.sub ? 'tot op-subtot' : 'tot'; else tr.setAttribute('data-key', rw.name + ',' + g.o);
      const c0 = tr.insertCell(); c0.append(OP.el(tot ? 'span' : 'b', null, rw.name)); const c1 = tr.insertCell(); const pn = OP.el('span', null, g.o); pn.style.borderLeft = '4px solid ' + OP.colors[g.o]; pn.style.paddingLeft = '6px'; c1.append(pn);
      rw.d.forEach((v) => { const td = tr.insertCell(); td.append(OP.el('span', null, OP.num(v)), OP.el('div', 'mute', rw.q ? OP.pct(v / rw.q, 0) : '—')); });
      const tq = tr.insertCell(); tq.append(OP.el('b', null, OP.num(rw.q))); }); if (gi < gs.length - 1) { const sp = tb.insertRow(); sp.className = 'gap'; const c = sp.insertCell(); c.colSpan = 8; } });
    el.append(t);
  });

  // ---------- loading screen ----------
  const LOGO = 'assets/ffebcb58bd242564d7ddac0176539141.svg';
  dash.draw('loader', (el) => {
    const ids = ['info', 'kpi', 'tsh', 'daily', 'mix', 'tenor', 'stores', 'channel', 'weekly', 'ero', 'insentif'];
    const st = ids.map((id) => OP.status(id)); const ok = st.filter((s) => s === 'ok').length; const err = st.includes('error');
    if (ok === ids.length) { el.classList.add('gone'); el.replaceChildren(); return; }
    el.classList.remove('gone'); el.replaceChildren();
    const c = OP.el('div', 'op-ld'); const lg = OP.el('div', 'lg'); const im = document.createElement('img'); im.src = LOGO; im.alt = 'Logo Operator Bali Nusra'; lg.append(im);
    const pb = OP.el('div', 'pb'); const bi = document.createElement('i'); bi.style.width = Math.round(100 * ok / ids.length) + '%'; pb.append(bi);
    if (err) c.append(lg, OP.el('b', null, 'Data gagal dimuat — coba refresh halaman.'));
    else c.append(lg, OP.el('div', 'sp'), OP.el('b', null, 'Memuat dashboard Operator…'), pb, OP.el('small', null, ok + ' dari ' + ids.length + ' data siap'));
    el.append(c);
  });
  // ---------- insentif ERO per provider (skema Indosat hijau, Telkomsel merah, XL biru) ----------
  const INCC = { Indosat: '#f2b705', Telkomsel: '#d32f2f', 'XL Axiata': '#1f5fd1' };
  const incRows = () => { const r = OP.rows('insentif'); if (!r) return null; const p = P(); return r.filter((x) => (p.region === 'SEMUA' || x.territory === p.region) && (!p.tsh || x.tsh === p.tsh)); };
  dash.draw('inctables', (el) => {
    const r = incRows(); if (!r) return OP.wait(el, 'insentif');
    el.replaceChildren(); const p = P(); const ops = p.op === 'SEMUA' ? ['Indosat', 'Telkomsel', 'XL Axiata'] : [p.op];
    for (const o of ops) {
      const items = new Map(); r.filter((x) => x.operator === o).forEach((x) => { const k = x.item; const v = items.get(k) || { item: k, rate: x.rate, qty: 0, inc: 0 }; v.qty += x.qty; v.inc += x.inc; items.set(k, v); });
      const rows = [...items.values()].sort((a, b) => b.inc - a.inc);
      const card = OP.el('div', 'bv-card op-inc'); card.style.setProperty('--ic', INCC[o]); if (o === 'Indosat') card.style.setProperty('--ict', '#3a2c00');
      const hd = OP.el('div', 'hd'); hd.append(OP.el('b', null, o), OP.el('span', null, 'Total ' + OP.rp(d3.sum(rows, (x) => x.inc))));
      const t = OP.el('table', 'bv-tbl'); t.setAttribute('data-source', 'insentif'); t.setAttribute('data-row-key', 'item');
      const hr = t.createTHead().insertRow(); [['Paket / SKU', 'item', 'l'], ['Insentif/unit', 'rate', ''], ['Unit', 'qty', ''], ['Total insentif', 'inc', '']].forEach(([l, f, c]) => { const th = OP.el('th', c || null, l); th.setAttribute('data-field', f); hr.append(th); });
      const tb = t.createTBody();
      if (!rows.length) { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = 4; td.className = 'mute'; td.textContent = 'Belum ada penjualan yang masuk skema.'; }
      rows.forEach((x) => { const tr = tb.insertRow(); tr.setAttribute('data-key', x.item); const c = (v, cl) => { const td = tr.insertCell(); if (cl) td.className = cl; td.textContent = v; };
        c(x.item, 'l'); c(OP.rpFull(x.rate)); c(OP.num(x.qty)); c(OP.rp(x.inc)); });
      const tf = OP.el('tfoot'); const tr = OP.el('tr', 'tot'); tf.append(tr); ['Total', '', OP.num(d3.sum(rows, (x) => x.qty)), OP.rp(d3.sum(rows, (x) => x.inc))].forEach((v, j) => { const td = tr.insertCell(); if (!j) td.className = 'l'; td.textContent = v; }); t.append(tf);
      const sc = OP.el('div', 'tw'); sc.append(t); card.append(hd, sc); el.append(card);
    }
  });
  dash.draw('inctsh', (el) => {
    const r = OP.rows('tsh'), k = OP.rows('kpi'); if (!r || !k) return OP.wait(el, 'tsh');
    el.replaceChildren(); const p = P(); const ops = ['Indosat', 'Telkomsel', 'XL Axiata'];
    const names = [...new Set(r.filter((x) => inTerr(x) && x.operator === 'SEMUA').sort((a, b) => (b.inc || 0) - (a.inc || 0)).map((x) => x.tsh))];
    const t = OP.el('table', 'bv-tbl op-inctsh'); t.setAttribute('data-source', 'tsh'); t.setAttribute('data-row-key', 'tsh,operator');
    const hr = t.createTHead().insertRow(); const h0 = OP.el('th', 'l', 'TSH'); h0.setAttribute('data-field', 'tsh'); hr.append(h0);
    ops.forEach((o) => { const th = OP.el('th', null, o); th.setAttribute('data-field', 'inc'); th.style.color = o === 'Indosat' ? '#b88a00' : INCC[o]; hr.append(th); }); const ht = OP.el('th', null, 'Total'); ht.setAttribute('data-field', 'inc'); hr.append(ht);
    const tb = t.createTBody();
    const tshTerr = new Map(r.filter((x) => x.operator === 'SEMUA').map((x) => [x.tsh, x.territory]));
    const kLine = (tr, T, label) => { const c0 = tr.insertCell(); c0.className = 'l'; c0.textContent = label;
      [...ops, 'SEMUA'].forEach((o) => { const x = k.find((q) => q.territory === T && q.operator === o); const td = tr.insertCell(); td.append(OP.span(OP.rp(x ? x.inc : 0), 'kpi', 'inc', OP.w({ territory: T, operator: o }))); }); };
    terrGroups(names, (n) => tshTerr.get(n)).forEach(([T, grp]) => { grp.forEach((n) => { const tr = tb.insertRow(); tr.setAttribute('data-key', n + ',SEMUA'); const c0 = tr.insertCell(); c0.className = 'l'; c0.append(OP.el('b', null, n));
      ops.forEach((o) => { const x = r.find((q) => q.tsh === n && q.operator === o); const td = tr.insertCell(); td.append(OP.span(OP.rp(x ? x.inc : 0), 'tsh', 'inc', OP.w({ tsh: n, operator: o }))); });
      const x = r.find((q) => q.tsh === n && q.operator === 'SEMUA'); const td = tr.insertCell(); td.append(OP.span(OP.rp(x ? x.inc : 0), 'tsh', 'inc', OP.w({ tsh: n, operator: 'SEMUA' }), null, 'b')); });
      if (T != null) { const tr = tb.insertRow(); tr.className = 'tot op-subtot'; kLine(tr, T, T); } });
    const tf = OP.el('tfoot'); const tr = OP.el('tr', 'tot tshtot'); tf.append(tr); kLine(tr, p.terr, 'Total ' + terrLabel());
    t.append(tf); el.append(t);
  });
  dash.draw('incgap', (el) => {
    const r = OP.rows('inc_gap'); if (!r) return OP.wait(el, 'inc_gap');
    el.replaceChildren(); const p = P();
    const d = r.filter((x) => (p.region === 'SEMUA' || x.territory === p.region) && (p.op === 'SEMUA' || x.operator === p.op));
    const m = new Map(); d.forEach((x) => { const k = x.operator + '|' + x.article + '|' + x.reason; const v = m.get(k) || { ...x, qty: 0, ch: new Set() }; v.qty += x.qty; x.channels.split(', ').forEach((c) => v.ch.add(c)); m.set(k, v); });
    const rows = [...m.values()].sort((a, b) => b.qty - a.qty);
    if (!rows.length) { el.append(OP.el('p', 'bv-empty', 'Semua penjualan operator masuk skema insentif.')); return; }
    const t = OP.el('table', 'bv-tbl'); t.setAttribute('data-source', 'inc_gap'); t.setAttribute('data-row-key', 'territory,operator,article,reason');
    const hr = t.createTHead().insertRow(); [['Provider', 'operator'], ['Produk', 'article'], ['Alasan', 'reason'], ['Channel', 'channels'], ['Unit', 'qty']].forEach(([l, f]) => { const th = OP.el('th', f === 'qty' ? null : 'l', l); th.setAttribute('data-field', f); hr.append(th); });
    const tb = t.createTBody();
    rows.forEach((x) => { const tr = tb.insertRow(); const c = (v, cl) => { const td = tr.insertCell(); if (cl) td.className = cl; if (v instanceof Node) td.append(v); else td.textContent = v; };
      const pn = OP.el('b', null, x.operator); pn.style.color = INCC[x.operator] || 'inherit'; c(pn, 'l'); c(x.article, 'l'); c(x.reason, 'l ' + (x.reason.startsWith('channel') ? 'warn' : 'mute')); c([...x.ch].join(', '), 'l mute'); c(OP.num(x.qty)); });
    el.append(t);
  });
})();
