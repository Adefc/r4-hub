/* Komparasi head-to-head 2 TSH: semua isi dashboard dibandingkan berdampingan. */
(() => {
  const P = () => OP.p();
  const OPS3 = ['Indosat', 'XL Axiata', 'Telkomsel'];
  const inReg = (x) => { const p = P(); return p.region === 'SEMUA' || x.territory === p.region; };

  // daftar TSH di territory (urut MTD semua operator) + pasangan aktif (param cmpa / cmpb)
  const allTsh = () => { const t = OP.rows('tsh'); if (!t) return null;
    return [...new Set(t.filter((x) => inReg(x) && x.operator === 'SEMUA').sort((a, b) => b.mtd - a.mtd).map((x) => x.tsh))]; };
  // default kosong: komparasi baru jalan setelah user memilih kedua TSH
  const chosen = () => { const a = allTsh() || [], q = dash.params() || {};
    const A = a.includes(q.cmpa) ? q.cmpa : '', B = a.includes(q.cmpb) && q.cmpb !== A ? q.cmpb : '';
    return [A, B]; };
  const picked = () => { const a = allTsh(); if (!a || a.length < 2) return null; const s = chosen(); return s[0] && s[1] ? s : null; };
  const color = (n) => { const s = picked() || []; return s.indexOf(n) === 1 ? '#e0457b' : '#3b6fe0'; };
  const row = (n, o) => (OP.rows('tsh') || []).find((x) => x.tsh === n && x.operator === o) || null;
  const setPick = (s) => OP.busy(() => dash.setParams({ cmpa: s[0], cmpb: s[1] }));
  const dot = (c) => { const i = document.createElement('i'); i.className = 'cmp-dot'; i.style.background = c; return i; };
  const need = (el, ids) => { for (const id of ids) if (!OP.rows(id)) { OP.wait(el, id); return false; } return true; };
  const few = (el) => el.replaceChildren(OP.el('p', 'bv-empty', (allTsh() || []).length < 2 ? 'Butuh minimal 2 TSH di territory ini untuk dibandingkan.' : 'Pilih TSH A dan TSH B di atas untuk mulai membandingkan.'));

  // ---------- pemilih TSH A vs TSH B ----------
  dash.draw('cmppick', (el) => {
    const a = allTsh(); if (!a) return OP.wait(el, 'tsh'); if (a.length < 2) return few(el); const s = chosen();
    el.replaceChildren();
    const mk = (k, lab) => { const w = OP.el('label', 'cmp-pk'); w.style.setProperty('--c', k ? '#e0457b' : '#3b6fe0'); w.append(OP.el('span', 'cmp-pl', lab));
      const sel = document.createElement('select'); sel.className = 'dash-select'; sel.setAttribute('aria-label', lab);
      sel.add(new Option('— Pilih TSH —', '')); a.forEach((n) => { const o = new Option(n, n); if (n === s[1 - k]) o.disabled = true; sel.add(o); }); sel.value = s[k];
      sel.onchange = () => { const nx = [...s]; nx[k] = sel.value; setPick(nx); }; w.append(sel); return w; };
    const sw = OP.el('button', 'cmp-swap', '⇄'); sw.type = 'button'; sw.title = 'Tukar posisi'; sw.setAttribute('aria-label', 'Tukar TSH A dan B'); sw.onclick = () => setPick([s[1], s[0]]);
    el.append(mk(0, 'TSH A'), sw, mk(1, 'TSH B'));
  });
  dash.draw('cmpsub', (el) => { const s = picked(); const p = P(); document.documentElement.classList.toggle('op-nocmp', !s);
    el.textContent = s ? s[0] + ' vs ' + s[1] + ' · ' + (p.op === 'SEMUA' ? 'semua operator' : p.op) + ' · ' + (p.region === 'SEMUA' ? 'semua territory' : p.region) : 'Pilih TSH A dan TSH B'; });

  // ---------- head-to-head ----------
  const M = [
    { g: 'Pencapaian' },
    { l: 'Target', f: 'target', fmt: 'rp' },
    { l: 'MTD', f: 'mtd', fmt: 'rp', b: 1 },
    { l: '% Ach MTD', f: 'ach', fmt: 'pct', b: 1, st: true },
    { l: 'Estimasi akhir bulan', f: 'est_pct', fmt: 'pct', b: 1, st: true },
    { l: 'Gap ke target', f: 'gap', fmt: 'rp', b: -1 },
    { l: 'Butuh / hari s/d closing', f: 'need_daily', fmt: 'rp', b: -1 },
    { l: 'Rata-rata / hari', f: 'avg_daily', fmt: 'rp', b: 1 },
    { l: 'Rata-rata 7 hari', f: 'avg7', fmt: 'rp', b: 1 },
    { l: 'WoW', f: 'wow', fmt: 'sp', b: 1 },
    { l: 'MoM', f: 'mom', fmt: 'sp', b: 1 },
    { g: 'Produktivitas' },
    { l: 'Unit operator', f: 'qty', fmt: 'num', b: 1 },
    { l: 'Transaksi', f: 'trx', fmt: 'num', b: 1 },
    { l: 'Unit HP/iPhone', f: 'dev', fmt: 'num' },
    { l: 'AR%', f: 'ar', fmt: 'pct', b: 1 },
    { l: 'Insentif ERO', f: 'inc', fmt: 'rp', b: 1 },
    { g: 'Mix operator', all: true },
    { l: 'Indosat', f: 'mix_indosat', fmt: 'pct', all: true },
    { l: 'XL Axiata', f: 'mix_xl', fmt: 'pct', all: true },
    { l: 'Telkomsel', f: 'mix_telkomsel', fmt: 'pct', all: true },
    { g: 'Store' },
    { l: 'Jumlah store', f: 'stores', fmt: 'num' },
    { l: 'Store aktif jual', f: 'active', fmt: 'num' },
    { l: 'Store 0 jualan', f: 'zero', fmt: 'num', b: -1 },
    { l: 'Store idle ≥3 hari', f: 'idle3', fmt: 'num', b: -1 },
  ];
  const fmt = (v, k) => (k === 'rp' ? OP.rp(v) : k === 'pct' ? OP.pct(v) : k === 'sp' ? OP.sp(v) : OP.num(v));
  dash.draw('cmptable', (el) => {
    if (!need(el, ['tsh'])) return; const s = picked(); if (!s || s.length < 2) return few(el);
    const p = P(), t = OP.el('table', 'bv-tbl cmp-tbl'); t.setAttribute('data-row-key', 'k');
    const hr = document.createElement('tr'); hr.append(OP.el('th', null, 'Metrik'));
    s.forEach((n) => { const th = OP.el('th'); th.append(dot(color(n)), n); hr.append(th); }); hr.append(OP.el('th', null, 'Selisih A − B'), OP.el('th', null, 'Unggul'));
    const th = document.createElement('thead'); th.append(hr); t.append(th);
    const tb = document.createElement('tbody'); t.append(tb);
    const rank = [...s].sort((a, b) => ((row(b, p.op) || {}).est_pct || 0) - ((row(a, p.op) || {}).est_pct || 0));
    const tr0 = document.createElement('tr'); tr0.setAttribute('data-key', 'rank'); tr0.append(OP.el('td', null, 'Peringkat estimasi'));
    const pos = (n) => (OP.rows('tsh') || []).filter((x) => inReg(x) && x.operator === p.op).sort((a, b) => (b.est_pct || 0) - (a.est_pct || 0)).findIndex((x) => x.tsh === n) + 1;
    const nAll = (allTsh() || []).length; s.forEach((n) => { const k = pos(n); tr0.append(OP.el('td', 'cmp-rank r' + Math.min(k, 3), '#' + k + ' dari ' + nAll)); }); tr0.append(OP.el('td', 'mute', '—'));
    { const w = rank[0]; const td = OP.el('td', 'cmp-win'); td.append(dot(color(w)), w); tr0.append(td); } tb.append(tr0);
    let win = [0, 0];
    const metrics = M.filter((m) => !m.all || p.op === 'SEMUA');
    if (p.op === 'SEMUA') { metrics.push({ g: 'Per provider · % ach MTD / estimasi' });
      OPS3.forEach((o) => metrics.push({ l: o, prov: o })); }
    metrics.forEach((m, mi) => {
      const tr = document.createElement('tr');
      if (m.g) { tr.className = 'cmp-g'; tr.setAttribute('data-key', 'g' + mi); const td = OP.el('td', null, m.g); td.colSpan = s.length + 3; tr.append(td); tb.append(tr); return; }
      tr.setAttribute('data-key', m.prov ? 'prov-' + m.prov : m.f); tr.append(OP.el('td', null, m.l));
      if (m.prov) {
        const thr = OP.thr[m.prov];
        s.forEach((n) => { const x = row(n, m.prov), td = OP.el('td', 'cmp-prov ' + OP.passCls(x, thr));
          const w = OP.w({ tsh: n, operator: m.prov });
          td.append(OP.span(OP.pct(x && x.ach), 'tsh', 'ach', w), OP.el('span', 'cmp-sep', ' / '), OP.span(OP.pct(x && x.est_pct), 'tsh', 'est_pct', w, 'cmp-est'));
          tr.append(td); });
        const xa = row(s[0], m.prov), xb = row(s[1], m.prov); const dv = xa && xb ? xa.est_pct - xb.est_pct : null;
        tr.append(OP.el('td', dv == null ? 'mute' : dv >= 0 ? 'ok' : 'bad', dv == null ? '—' : (dv >= 0 ? '+' : '−') + OP.pct(Math.abs(dv)).replace('%', ' poin') + ' est'));
        const wt = dv == null || dv === 0 ? null : dv > 0 ? s[0] : s[1]; const tw = OP.el('td', 'cmp-win'); if (wt) { tw.append(dot(color(wt)), wt); win[s.indexOf(wt)]++; } else tw.textContent = '—'; tr.append(tw);
        tb.append(tr); return;
      }
      const vals = s.map((n) => { const x = row(n, p.op); return x ? x[m.f] : null; });
      const ok = vals.filter((v) => v != null && !isNaN(v));
      const hi = ok.length ? Math.max(...ok) : null, lo = ok.length ? Math.min(...ok) : null;
      s.forEach((n, i) => { const v = vals[i];
        let c = m.st ? OP.stat(v) : '';
        if (m.b && ok.length >= 2 && hi !== lo && v === (m.b > 0 ? hi : lo)) c += ' cmp-best';
        const td = OP.el('td', c.trim() || null); td.append(OP.span(fmt(v, m.fmt), 'tsh', m.f, OP.w({ tsh: n, operator: p.op }))); tr.append(td); });
      const [va, vb] = vals; let dt = '—', dc = 'mute';
      if (va != null && vb != null) { const d = va - vb; const sg = d > 0 ? '+' : d < 0 ? '−' : '';
        dt = m.fmt === 'rp' ? sg + OP.rp(Math.abs(d)) : m.fmt === 'num' ? sg + OP.num(Math.abs(d)) : sg + (Math.abs(d) * 100).toFixed(1).replace('.', ',') + ' poin';
        if (m.b) dc = d * m.b > 0 ? 'ok' : d * m.b < 0 ? 'bad' : 'mute'; else dc = ''; }
      tr.append(OP.el('td', dc || null, dt));
      const tw = OP.el('td', 'cmp-win'); if (m.b && va != null && vb != null && va !== vb) { const wn = (va - vb) * m.b > 0 ? s[0] : s[1]; tw.append(dot(color(wn)), wn); win[s.indexOf(wn)]++; } else tw.textContent = '—'; tr.append(tw);
      tb.append(tr);
    });
    const sc = OP.el('div', 'cmp-score'); s.forEach((n, k) => { const d = OP.el('div', 'cmp-sc' + (win[k] > win[1 - k] ? ' lead' : '')); d.style.setProperty('--c', color(n));
      d.append(OP.el('span', null, n), OP.el('b', null, String(win[k]))); sc.append(d); if (!k) sc.append(OP.el('span', 'cmp-vs', 'metrik unggul')); });
    el.replaceChildren(sc, t);
  });

  // ---------- kumulatif % ach per hari ----------
  const lineChart = (el, series, opt) => {
    el.replaceChildren(); const W = el.clientWidth || 600, H = opt.h || 260, m = { t: 10, r: 86, b: 24, l: 40 };
    const xs = opt.x, x = d3.scalePoint().domain(xs).range([m.l, W - m.r]);
    const ymax = d3.max(series, (s) => d3.max(s.v, (d) => d.y)) || 0;
    const y = d3.scaleLinear().domain([0, Math.max(ymax, opt.ymin || 0) * 1.08 || 1]).nice().range([H - m.b, m.t]);
    const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', opt.label);
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat((v) => Math.round(v * 100) + '%')).call((g) => g.select('.domain').remove());
    const every = Math.ceil(xs.length / (W < 520 ? 6 : 12));
    svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickFormat((d, k) => (k % every === 0 ? opt.tick(d) : '')).tickSize(0).tickPadding(6));
    if (opt.ref) { const ln = d3.line().x((d) => x(d.x)).y((d) => y(d.y));
      svg.append('path').attr('d', ln(opt.ref)).attr('fill', 'none').style('stroke', 'var(--color-fg-muted)').attr('stroke-dasharray', '5 4').attr('stroke-width', 1.3); }
    if (opt.hline != null) svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(opt.hline)).attr('y2', y(opt.hline)).style('stroke', 'var(--color-fg-muted)').attr('stroke-dasharray', '5 4');
    const ln = d3.line().defined((d) => d.y != null).x((d) => x(d.x)).y((d) => y(d.y));
    series.forEach((s) => svg.append('path').attr('d', ln(s.v)).attr('fill', 'none').style('stroke', s.c).attr('stroke-width', 2.4).attr('stroke-linejoin', 'round'));
    // label ujung, diberi jarak minimal 13px
    const ends = series.map((s) => { const l = [...s.v].reverse().find((d) => d.y != null); return l ? { s, x: x(l.x), y: y(l.y), v: l.y } : null; }).filter(Boolean).sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 13) ends[i].y = ends[i - 1].y + 13;
    ends.forEach((e) => { svg.append('circle').attr('cx', e.x).attr('cy', y(e.v)).attr('r', 3).style('fill', e.s.c);
      svg.append('text').attr('x', e.x + 6).attr('y', e.y + 4).style('fill', e.s.c).style('font-weight', 600).style('font-size', '11px').text(e.s.n + ' ' + Math.round(e.v * 100) + '%'); });
    const tip = OP.tip(el);
    svg.append('g').selectAll('rect').data(xs).join('rect').attr('x', (d) => x(d) - x.step() / 2).attr('width', x.step()).attr('y', m.t).attr('height', H - m.t - m.b).attr('fill', 'transparent')
      .on('mousemove', (ev, d) => { const [px, py] = d3.pointer(ev, el);
        const lines = series.map((s) => { const p = s.v.find((q) => q.x === d); return [s.n, p && p.y != null ? OP.pct(p.y) : '—', s.c]; }).sort((a, b) => parseFloat(b[1]) - parseFloat(a[1]) || 0);
        if (opt.refName && opt.ref) { const r = opt.ref.find((q) => q.x === d); if (r) lines.push([opt.refName, OP.pct(r.y)]); }
        OP.showTip(el, tip, px, py, opt.title(d), lines); })
      .on('mouseleave', () => { tip.hidden = true; });
  };
  dash.draw('cmprace', (el) => {
    if (!need(el, ['tsh', 'daily', 'info'])) return; const s = picked(); if (!s || s.length < 2) return few(el);
    const p = P(), i = (OP.rows('info') || [])[0], d = OP.rows('daily');
    const days = d3.range(1, i.day + 1).map((k) => i.month.slice(0, 8) + String(k).padStart(2, '0'));
    const series = s.map((n) => { const tg = (row(n, p.op) || {}).target || 0; const by = new Map(d.filter((x) => x.territory === 'TSH:' + n && x.operator === p.op).map((x) => [x.date, x.rev]));
      let c = 0; return { n, c: color(n), v: days.map((dt) => { c += by.get(dt) || 0; return { x: dt, y: tg ? c / tg : null }; }) }; });
    lineChart(el, series, { x: days, label: 'Kumulatif % ach per TSH', tick: (dt) => String(+dt.slice(8)), title: (dt) => OP.dlong(dt),
      ref: days.map((dt, k) => ({ x: dt, y: (k + 1) / i.days_in_month })), refName: 'Ideal' });
  });

  // ---------- AR% mingguan ----------
  dash.draw('cmpar', (el) => {
    if (!need(el, ['weekly'])) return; const s = picked(); if (!s || s.length < 2) return few(el);
    const p = P(), w = OP.rows('weekly').filter((x) => x.level === 'tsh' && x.operator === p.op);
    const weeks = [...new Set(w.map((x) => x.week))].sort();
    const series = s.map((n) => ({ n, c: color(n), v: weeks.map((k) => { const r = w.find((x) => x.name === n && x.week === k); return { x: k, y: r ? r.ar : null }; }) }));
    lineChart(el, series, { x: weeks, label: 'AR% mingguan per TSH', tick: (k) => { const d = new Date(k + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 3); const y = new Date(Date.UTC(d.getUTCFullYear(), 0, 4)); return 'W' + (1 + Math.round(((d - y) / 864e5 - 3 + (y.getUTCDay() + 6) % 7) / 7)); }, title: (k) => 'Minggu ' + OP.dlong(k), h: 240 });
  });

  // ---------- per provider: ach vs estimasi vs threshold ----------
  dash.draw('cmpprov', (el) => {
    if (!need(el, ['tsh'])) return; const s = picked(); if (!s || s.length < 2) return few(el);
    const p = P(), ops = p.op === 'SEMUA' ? OPS3 : [p.op]; el.replaceChildren();
    ops.forEach((o) => { const thr = OP.thr[o] || 1, box = OP.el('div', 'cmp-pv');
      const h = OP.el('h3'); h.append(dot(OP.colors[o]), o + ' '); h.append(OP.el('small', null, 'threshold ' + OP.pct(thr, 0))); box.append(h);
      const mx = Math.max(1.1, ...s.map((n) => Math.max((row(n, o) || {}).est_pct || 0, (row(n, o) || {}).ach || 0)));
      s.forEach((n) => { const x = row(n, o), r = OP.el('div', 'cmp-bar');
        const nm = OP.el('span', 'nm'); nm.append(dot(color(n)), n);
        const tr = OP.el('span', 'tr'); const f = OP.el('i', 'f'); f.style.width = Math.min(100, ((x && x.ach) || 0) / mx * 100) + '%'; f.style.background = OP.colors[o];
        const e = OP.el('i', 'e'); e.style.left = Math.min(100, ((x && x.est_pct) || 0) / mx * 100) + '%';
        const t = OP.el('i', 't'); t.style.left = (thr / mx * 100) + '%'; tr.append(f, e, t);
        const v = OP.el('span', 'v ' + OP.passCls(x, thr)); const w = OP.w({ tsh: n, operator: o });
        v.append(OP.span(OP.pct(x && x.ach), 'tsh', 'ach', w), OP.el('small', null, ' est '), OP.span(OP.pct(x && x.est_pct), 'tsh', 'est_pct', w));
        r.append(nm, tr, v); box.append(r); });
      el.append(box); });
    el.append(OP.el('p', 'cmp-note', 'Isi bar = % ach MTD · garis putus = estimasi akhir bulan · garis hitam = threshold. Hijau: ach & estimasi ≥ threshold, kuning: baru estimasi yang lolos.'));
  });

  // ---------- tenor mix (qty) ----------
  dash.draw('cmptenor', (el) => {
    if (!need(el, ['tenor'])) return; const s = picked(); if (!s || s.length < 2) return few(el);
    const p = P(), r = OP.rows('tenor').filter((x) => inReg(x) && (p.op === 'SEMUA' || x.operator === p.op)); el.replaceChildren();
    s.forEach((n) => { const q = OP.TEN.map((tn) => d3.sum(r.filter((x) => x.tsh === n && x.tenor === tn), (x) => Math.max(0, x.qty || 0))), tot = d3.sum(q);
      const row_ = OP.el('div', 'cmp-bar'); const nm = OP.el('span', 'nm'); nm.append(dot(color(n)), n);
      const tr = OP.el('span', 'tr stk'); q.forEach((v, k) => { if (!v) return; const seg = OP.el('i', 'sg'); seg.style.width = (v / tot * 100) + '%'; seg.style.background = OP.TENC[OP.TEN[k]];
        seg.title = OP.TEN[k] + ': ' + OP.num(v) + ' unit (' + OP.pct(v / tot, 0) + ')'; if (v / tot >= 0.09) seg.textContent = Math.round(v / tot * 100) + '%'; tr.append(seg); });
      row_.append(nm, tr, OP.el('span', 'v', OP.num(tot) + ' unit')); el.append(row_); });
    const lg = OP.el('div', 'bv-gleg'); OP.TEN.forEach((tn) => { const sp = OP.el('span'); const i = document.createElement('i'); i.style.background = OP.TENC[tn]; sp.append(i, tn); lg.append(sp); }); el.append(lg);
  });

  // ---------- status store ----------
  dash.draw('cmpstore', (el) => {
    if (!need(el, ['stores'])) return; const s = picked(); if (!s || s.length < 2) return few(el);
    const p = P(), st = OP.rows('stores').filter((x) => inReg(x) && x.operator === p.op); el.replaceChildren();
    const K = [['ok', 'On track ≥100%', '#1f9d6b'], ['warn', 'Waspada 85–99%', '#f08c2e'], ['bad', 'Kritis <85%', '#e0457b']];
    s.forEach((n) => { const rs = st.filter((x) => x.tsh === n && x.target > 0); const c = K.map(([k]) => rs.filter((x) => OP.stat(x.est_pct) === k).length), tot = d3.sum(c);
      const row_ = OP.el('div', 'cmp-bar'); const nm = OP.el('span', 'nm'); nm.append(dot(color(n)), n);
      const tr = OP.el('span', 'tr stk'); c.forEach((v, k) => { if (!v) return; const seg = OP.el('i', 'sg'); seg.style.width = (v / tot * 100) + '%'; seg.style.background = K[k][2]; seg.textContent = v; seg.title = K[k][1] + ': ' + v + ' store'; tr.append(seg); });
      row_.append(nm, tr, OP.el('span', 'v', tot + ' store')); el.append(row_); });
    const lg = OP.el('div', 'bv-gleg'); K.forEach(([, l, c]) => { const sp = OP.el('span'); const i = document.createElement('i'); i.style.background = c; sp.append(i, l); lg.append(sp); }); el.append(lg);
  });

  // ---------- channel × TSH ----------
  dash.draw('cmpch', (el) => {
    if (!need(el, ['channel'])) return; const s = picked(); if (!s || s.length < 2) return few(el);
    const p = P(), r = OP.rows('channel').filter((x) => x.operator === p.op && s.some((n) => x.territory === 'TSH:' + n));
    const chs = [...d3.rollup(r, (v) => d3.sum(v, (x) => x.mtd), (x) => x.channel)].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    if (!chs.length) return el.replaceChildren(OP.el('p', 'bv-empty', 'Belum ada data channel.'));
    const t = OP.el('table', 'bv-tbl cmp-tbl'); t.setAttribute('data-row-key', 'channel');
    const hr = document.createElement('tr'); hr.append(OP.el('th', null, 'Channel')); s.forEach((n) => { const th = OP.el('th'); th.append(dot(color(n)), n); hr.append(th); });
    const th = document.createElement('thead'); th.append(hr); t.append(th); const tb = document.createElement('tbody'); t.append(tb);
    chs.forEach((ch) => { const tr = document.createElement('tr'); tr.setAttribute('data-key', ch); tr.append(OP.el('td', null, ch));
      s.forEach((n) => { const x = r.find((q) => q.territory === 'TSH:' + n && q.channel === ch); const td = OP.el('td', x ? 'cmp-cell ' + OP.stat(x.est_pct) : 'mute');
        if (x) { const w = OP.w({ territory: 'TSH:' + n, operator: p.op, channel: ch });
          td.append(OP.span(OP.pct(x.ach), 'channel', 'ach', w, 'cmp-big'), OP.el('br'), OP.span(OP.rp(x.mtd), 'channel', 'mtd', w, 'cmp-sm'), OP.el('span', 'cmp-sm', ' · est '), OP.span(OP.pct(x.est_pct, 0), 'channel', 'est_pct', w, 'cmp-sm'));
        } else td.textContent = '—';
        tr.append(td); });
      tb.append(tr); });
    el.replaceChildren(t);
  });

  // ---------- top 3 ERO per TSH ----------
  dash.draw('cmpero', (el) => {
    if (!need(el, ['promotor'])) return; const s = picked(); if (!s || s.length < 2) return few(el);
    const p = P(), r = OP.rows('promotor'); el.replaceChildren();
    s.forEach((n) => { const c = OP.el('div', 'cmp-ero'); c.style.setProperty('--c', color(n));
      const h = OP.el('h3'); h.append(dot(color(n)), n); c.append(h);
      const top = r.filter((x) => x.territory === 'TSH:' + n && x.operator === p.op).sort((a, b) => a.rank - b.rank).slice(0, 3);
      if (!top.length) c.append(OP.el('p', 'bv-empty', 'Belum ada penjualan.'));
      const ol = OP.el('ol'); top.forEach((x) => { const li = OP.el('li'); const w = OP.w({ territory: 'TSH:' + n, operator: p.op, rank: x.rank });
        li.append(OP.span(x.promotor, 'promotor', 'promotor', w, 'nm'), OP.el('small', null, x.store), OP.span(OP.rp(x.rev), 'promotor', 'rev', w, 'rv'), OP.el('small', 'q', OP.num(x.qty) + ' unit')); ol.append(li); });
      c.append(ol); el.append(c); });
  });

  // ---------- sorotan komparasi ----------
  dash.draw('cmpins', (el) => {
    if (!need(el, ['tsh'])) return; const s = picked(); if (!s || s.length < 2) return few(el);
    const p = P(), rs = s.map((n) => ({ n, x: row(n, p.op) })).filter((q) => q.x); el.replaceChildren(); if (rs.length < 2) return;
    const by = (f, d = -1) => [...rs].sort((a, b) => d * ((a.x[f] ?? -1e18) - (b.x[f] ?? -1e18)));
    const IC = { ok: ['✓', '#1f9d6b'], warn: ['!', '#f08c2e'], bad: ['!', '#e0457b'], '': ['i', '#3b6fe0'] };
    const add = (cls, html) => { const li = OP.el('li'); const [ic, c] = IC[cls] || IC['']; const d = OP.el('span', 'd', ic); d.style.background = c;
      const sp = OP.el('span'); html.forEach((h) => sp.append(h)); li.append(d, sp); el.append(li); };
    const b = (t) => OP.el('b', null, t);
    const e = by('est_pct'); add('ok', [b(e[0].n), ' memimpin estimasi akhir bulan (' + OP.pct(e[0].x.est_pct) + '), ', b(e[e.length - 1].n), ' di bawahnya (' + OP.pct(e[e.length - 1].x.est_pct) + ') — selisih ' + ((e[0].x.est_pct - e[e.length - 1].x.est_pct) * 100).toFixed(1).replace('.', ',') + ' poin.']);
    const nd = by('need_daily'); if (nd[0].x.need_daily > 0) add('warn', [b(nd[0].n), ' butuh ' + OP.rp(nd[0].x.need_daily) + '/hari s/d closing — tertinggi; rata-rata 7 hari terakhir baru ' + OP.rp(nd[0].x.avg7) + '/hari.']);
    const ar = by('ar'); add('', ['AR% lebih tinggi ', b(ar[0].n), ' (' + OP.pct(ar[0].x.ar) + ') vs ', b(ar[ar.length - 1].n), ' (' + OP.pct(ar[ar.length - 1].x.ar) + ').']);
    const wo = by('wow'); add(wo[0].x.wow >= 0 ? 'ok' : '', ['Momentum minggu ini lebih baik: ', b(wo[0].n), ' (WoW ' + OP.sp(wo[0].x.wow) + ') vs ', b(wo[wo.length - 1].n), ' (' + OP.sp(wo[wo.length - 1].x.wow) + ').']);
    const id = by('idle3'); if (id[0].x.idle3 > 0) add('bad', [b(id[0].n), ' punya store idle ≥3 hari lebih banyak: ' + id[0].x.idle3 + ' dari ' + id[0].x.stores + ' store.']);
    if (p.op === 'SEMUA') OPS3.forEach((o) => { const thr = OP.thr[o]; const fail = s.filter((n) => { const x = row(n, o); return x && x.est_pct < thr; });
      if (fail.length) add('warn', [o + ': estimasi di bawah threshold ' + OP.pct(thr, 0) + ' → ', b(fail.join(', ')), '.']);
      else add('ok', [o + ': kedua TSH estimasinya lolos threshold ' + OP.pct(thr, 0) + '.']); });
  });
})();
