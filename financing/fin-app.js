(function () {
  const X = window.FX;
  const nf0 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
  const isNum = (v) => v !== null && v !== undefined && v !== '' && isFinite(v);
  const F = {
    rp: (v) => { if (!isNum(v)) return '—'; const a = Math.abs(v); return a >= 1e9 ? 'Rp ' + nf2.format(v / 1e9) + ' M' : a >= 1e6 ? 'Rp ' + nf1.format(v / 1e6) + ' jt' : 'Rp ' + nf0.format(v); },
    // juta; >= 1000 jt ditulis M (aturan Adee, perbaikan 2 Jan 2027). jtu = sama, dengan satuan jt bila bukan M
    jt: (v) => (!isNum(v) ? '—' : v === 0 ? '–' : Math.abs(v) >= 1e9 ? nf2.format(v / 1e9) + ' M' : nf0.format(v / 1e6)),
    jtu: (v) => { const s = F.jt(v); return /[M—–]$/.test(s) ? s : s + ' jt'; },
    ax: (v) => (Math.abs(v) >= 1e9 ? nf2.format(v / 1e9) + ' M' : nf0.format(v / 1e6)),
    jt1: (v) => (!isNum(v) ? '—' : v === 0 ? '–' : nf1.format(v / 1e6)),
    pct: (v) => (!isNum(v) ? '—' : nf1.format(v * 100) + '%'),
    pct0: (v) => (!isNum(v) ? '—' : nf0.format(v * 100) + '%'),
    spct: (v) => (!isNum(v) ? '—' : (v > 0 ? '▲ ' : v < 0 ? '▼ ' : '') + nf1.format(Math.abs(v) * 100) + '%'),
    pp: (v) => (!isNum(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + nf1.format(Math.abs(v) * 100) + ' pp'),
    int: (v) => (!isNum(v) ? '—' : nf0.format(v)),
    text: (v) => (v === null || v === undefined || v === '' ? '—' : String(v)),
    date: (v) => (v ? X.dlabel(v) : '—')
  };
  window.FF = F;
  const FC = { hci: '#d7263d', ind: '#1f9d6b', kdv: '#3b6fe0', akl: '#8b1a2b', spl: '#f08c2e', fo: '#8a94a6' };
  const PC = { cash: '#1f9d6b', debit: '#3b6fe0', qris: '#14b8a6', cc0: '#7c4ddb', ccr: '#a78bfa', fin: '#f08c2e', va: '#64748b', vch: '#e0457b', ti: '#b45309', onl: '#0ea5e9' };
  window.FCOL = { FC, PC };
  const tone = (el, v, mode) => {
    el.classList.remove('ok', 'bad', 'warn');
    if (!isNum(v) || !mode) return;
    if (mode === 'sign') el.classList.add(v > 0.0001 ? 'ok' : v < -0.0001 ? 'bad' : 'warn');
  };
  const pickRow = (rows, el) => {
    if (el.dataset.where) { const [k, v] = el.dataset.where.split('='); return rows.find((r) => String(r[k]) === decodeURIComponent(v)); }
    return rows[+(el.dataset.row || 0)];
  };
  const setLoading = (el, st) => { if (st !== 'loading') el.classList.remove('dash-skeleton'); };

  dash.draw('kv', (el) => {
    const d = dash.data(el.dataset.source);
    setLoading(el, d.status);
    if (d.status !== 'ok' || !d.data || !d.data.length) { el.textContent = '—'; return; }
    const row = pickRow(d.data, el);
    const v = row ? row[el.dataset.field] : null;
    const fmt = F[el.dataset.fmt] || F.text;
    tone(el, v, el.dataset.tone);
    const big = el.classList.contains('fx-big') || el.classList.contains('v');
    if (big && isNum(v) && v !== el._fxv && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const from = isNum(el._fxv) ? el._fxv : 0; el._fxv = v;
      const t0 = performance.now(), dur = 900, tok = (el._fxt = (el._fxt || 0) + 1);
      const step = (t) => {
        if (tok !== el._fxt) return;
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(k < 1 ? from + (v - from) * e : v);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    } else { el._fxv = v; el.textContent = fmt(v); }
  });

  dash.draw('word', (el) => {
    const k = dash.data('kpi');
    if (k.status !== 'ok' || !k.data.length) { el.textContent = '—'; return; }
    const v = k.data[0][el.dataset.field];
    el.textContent = !isNum(v) ? '—' : v >= 0 ? (el.dataset.up || 'naik') : (el.dataset.down || 'turun');
  });
  dash.draw('topfin', (el) => {
    const d = dash.data('byfin');
    if (d.status !== 'ok' || !d.data.length) { el.textContent = '—'; return; }
    const t = d.data.filter((r) => r.key !== 'total').sort((a, b) => b.mtd - a.mtd)[0];
    el.textContent = t && t.mtd ? t.label + ' (' + F.pct0(t.share) + ')' : '—';
  });
  dash.draw('scope', (el) => {
    const p = X.P();
    const parts = [p.terr && p.terr.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()), p.lob && 'LOB ' + p.lob, p.tsh && 'TSH ' + p.tsh, p.bu].filter(Boolean);
    el.textContent = parts.length ? parts.join(' · ') : 'Semua territory';
  });

  const FILT = [['terr', 'territory', 'Semua territory'], ['lob', 'lob', 'Semua LOB'], ['tsh', 'tsh', 'Semua TSH'], ['bu', 'bu', 'Semua BU']];
  dash.draw('filter', (sel) => {
    const name = sel.dataset.param; const def = FILT.find((f) => f[0] === name);
    const s = dash.data('sites');
    const p = X.P();
    const gv = (r, col) => (col === 'bu' ? X.bu(r.bu) : r[col]);
    let rows = s.status === 'ok' ? s.data : [];
    // territory selalu tampil lengkap (tidak disaring oleh TSH), daftar lain disaring oleh pilihan di atasnya
    for (const [pn, col] of FILT) if (pn !== name && p[pn] && !(name === 'terr' && pn === 'tsh')) rows = rows.filter((r) => gv(r, col) === p[pn]);
    const vals = [...new Set(rows.map((r) => gv(r, def[1])))].filter(Boolean).sort((a, b) => a.localeCompare(b));
    const cur = p[name] || '';
    if (cur && !vals.includes(cur)) vals.unshift(cur);
    const label = (v) => (name === 'terr' ? v.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : v);
    sel.replaceChildren(new Option(def[2], ''), ...vals.map((v) => new Option(label(v), v)));
    sel.value = cur;
    sel.onchange = () => {
      const v = sel.value, up = { [name]: v || (name === 'tsh' || name === 'terr' ? 'all' : null) };
      // ganti territory: TSH yang tidak ada di territory itu dilepas
      if (name === 'terr' && p.tsh && v && !(s.data || []).some((r) => r.territory === v && r.tsh === p.tsh)) up.tsh = 'all';
      dash.setParams(up);
    };
  });
  dash.draw('cutdate', (inp) => {
    const p = dash.data('period');
    if (p.status !== 'ok' || !p.data.length) return;
    const P = p.data[0];
    inp.min = P.min; inp.max = P.max;
    if (document.activeElement !== inp) inp.value = P.cut;
    inp.onchange = () => { if (inp.value && inp.validity.valid) dash.setParams({ cut: inp.value === P.max ? null : inp.value }); };
    inp.onblur = () => { inp.value = P.cut; };
  });

  function tipFor(box) {
    let t = box.querySelector(':scope > .fx-tip');
    if (!t) { t = document.createElement('div'); t.className = 'fx-tip'; t.hidden = true; box.appendChild(t); }
    return {
      show(ev, lines) {
        t.replaceChildren(...lines.map(([k, v, c], i) => {
          const r = document.createElement('div');
          if (i === 0) { const b = document.createElement('b'); b.textContent = k; r.appendChild(b); return r; }
          r.className = 'r'; const a = document.createElement('span'); a.className = 'k';
          if (c) { const i2 = document.createElement('i'); i2.style.background = c; a.appendChild(i2); }
          a.appendChild(document.createTextNode(k)); const b = document.createElement('span'); b.textContent = v; r.append(a, b); return r;
        }));
        t.hidden = false;
        const bb = box.getBoundingClientRect();
        let x = ev.clientX - bb.left + 12, y = ev.clientY - bb.top + 12;
        const w = t.offsetWidth, h = t.offsetHeight;
        if (x + w > bb.width) x = Math.max(0, ev.clientX - bb.left - w - 12);
        if (y + h > bb.height + 40) y = Math.max(0, ev.clientY - bb.top - h - 12);
        t.style.left = x + 'px'; t.style.top = y + 'px';
      },
      hide() { t.hidden = true; }
    };
  }
  const empty = (el, msg) => { const p = document.createElement('div'); p.className = 'fx-empty'; p.textContent = msg; el.replaceChildren(p); };
  const statusMsg = (st) => (st === 'error' ? 'Data gagal dimuat.' : st === 'loading' ? '' : 'Belum ada data.');
  const stackY = (r, keys, pre, k) => { let s = 0; for (const kk of keys) { s += r[pre + kk]; if (kk === k) break; } return s; };

  dash.draw('trend', (el) => {
    const d = dash.data('byday');
    setLoading(el, d.status);
    if (d.status !== 'ok' || !d.data.length) { empty(el, statusMsg(d.status)); return; }
    const rows = d.data;
    const hasLm = rows[0].sales_lm !== null;
    const W = Math.max(280, el.clientWidth), H = 280, m = { t: 22, r: 44, b: 30, l: 48 };
    const arLm = (r) => (hasLm && r.sales_lm ? (r.fin_lm || 0) / r.sales_lm : null);
    const x = d3.scaleBand().domain(rows.map((r) => r.date)).range([m.l, W - m.r]).padding(0.16);
    const xi = d3.scaleBand().domain(hasLm ? ['lm', 'cur'] : ['cur']).range([0, x.bandwidth()]).padding(0.06);
    const ymax = d3.max(rows, (r) => Math.max(r.sales, r.sales_lm || 0)) || 1;
    const y = d3.scaleLinear().domain([0, ymax * 1.08]).nice().range([H - m.b, m.t]);
    const svg = d3.create('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Sales per hari bulan ini dibanding sales tanggal yang sama bulan lalu');
    svg.append('g').attr('class', 'fx-grid').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat(F.ax)).call((g) => g.select('.domain').remove());
    svg.append('text').attr('class', 'fx-unit').attr('x', m.l - 6).attr('y', 10).attr('text-anchor', 'end').text('juta');
    const step = Math.ceil(rows.length / Math.max(4, Math.floor((W - m.l - m.r) / 34)));
    svg.append('g').attr('class', 'fx-axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(rows.map((r) => r.date).filter((_, i) => i % step === 0)).tickFormat((s) => +s.slice(8, 10)).tickSizeOuter(0));
    const col = svg.append('g').selectAll('g').data(rows).join('g').attr('class', (r) => 'fx-col' + (r.is_cut ? ' cut' : '')).style('cursor', 'pointer');
    col.append('rect').attr('x', (r) => x(r.date)).attr('width', x.bandwidth()).attr('y', m.t).attr('height', H - m.b - m.t).style('fill', 'transparent');
    if (hasLm) col.append('rect').attr('class', 'fx-bar-lm').attr('x', (r) => x(r.date) + xi('lm')).attr('width', xi.bandwidth()).attr('y', (r) => y(r.sales_lm || 0)).attr('height', (r) => y(0) - y(r.sales_lm || 0));
    col.append('rect').attr('class', (r) => 'fx-bar-cur' + (r.is_cut ? ' cut' : '') + (hasLm && r.sales < (r.sales_lm || 0) ? ' down' : '')).attr('x', (r) => x(r.date) + xi('cur')).attr('width', xi.bandwidth()).attr('y', (r) => y(r.sales)).attr('height', (r) => y(0) - y(r.sales));
    const pmax = Math.max(0.05, d3.max(rows, (r) => Math.max(r.fin_pct || 0, arLm(r) || 0)) * 1.2);
    const y2 = d3.scaleLinear().domain([0, pmax]).range([H - m.b, m.t]);
    svg.append('g').attr('class', 'fx-axis').attr('transform', `translate(${W - m.r},0)`).call(d3.axisRight(y2).ticks(4).tickFormat((v) => nf0.format(v * 100) + '%')).call((g) => g.select('.domain').remove());
    svg.append('text').attr('class', 'fx-unit').attr('x', W - m.r + 6).attr('y', 10).text('FIN%');
    const cx = (r) => x(r.date) + x.bandwidth() / 2;
    if (hasLm) {
      svg.append('path').datum(rows).attr('class', 'fx-ar-lm').attr('d', d3.line().defined((r) => arLm(r) !== null).x(cx).y((r) => y2(arLm(r))));
      svg.append('g').selectAll('circle').data(rows.filter((r) => arLm(r) !== null)).join('circle').attr('class', 'fx-ar-lm-dot').attr('r', 2.2).attr('cx', cx).attr('cy', (r) => y2(arLm(r)));
    }
    svg.append('path').datum(rows).attr('class', 'fx-ar-cur').attr('d', d3.line().defined((r) => r.fin_pct !== null).x(cx).y((r) => y2(r.fin_pct)));
    svg.append('g').selectAll('circle').data(rows.filter((r) => r.fin_pct !== null)).join('circle').attr('class', 'fx-ar-cur-dot').attr('r', 2.8).attr('cx', cx).attr('cy', (r) => y2(r.fin_pct));
    el.replaceChildren(svg.node());
    const tip = tipFor(el);
    col.on('mousemove', (ev, r) => tip.show(ev, [[r.label], ['Sales bulan ini', F.rp(r.sales)], ...(hasLm ? [['Sales tgl sama bln lalu', F.rp(r.sales_lm)], ['Selisih sales', F.spct(r.vs_lm)]] : []), ['FIN% bulan ini', F.pct(r.fin_pct)], ...(hasLm ? [['FIN% tgl sama bln lalu', F.pct(arLm(r))]] : []), ['Nota', F.int(r.nota)], ['Klik', 'review tanggal ini']]))
      .on('mouseleave', () => tip.hide())
      .on('click', (ev, r) => { const P = dash.data('period').data[0]; dash.setParams({ cut: P && r.date === P.max ? null : r.date }); });
  });

  dash.draw('weekchart', (el) => {
    const d = dash.data('byweek');
    setLoading(el, d.status);
    if (d.status !== 'ok' || !d.data.length) { empty(el, statusMsg(d.status)); return; }
    const W = Math.max(280, el.clientWidth), narrow = W < 520;
    const rows = narrow ? d.data.slice(-6) : d.data;
    const H = narrow ? 240 : 250, m = { t: 18, r: narrow ? 36 : 46, b: 40, l: narrow ? 40 : 52 };
    const x = d3.scaleBand().domain(rows.map((r) => r.week)).range([m.l, W - m.r]).padding(narrow ? 0.3 : 0.25);
    const y = d3.scaleLinear().domain([0, (d3.max(rows, (r) => r.fin) || 1) * 1.1]).nice().range([H - m.b, m.t]);
    const y2 = d3.scaleLinear().domain([0, Math.max(0.05, d3.max(rows, (r) => r.fin_pct || 0) * 1.25)]).range([H - m.b, m.t]);
    const svg = d3.create('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Financing per minggu per financier dan FIN% mingguan');
    svg.append('g').attr('class', 'fx-grid').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat(F.ax)).call((g) => g.select('.domain').remove());
    svg.append('g').attr('class', 'fx-axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickSizeOuter(0).tickFormat((w) => { const r = rows.find((o) => o.week === w); return w + (r && r.partial ? '*' : ''); }));
    if (x.step() >= 44) svg.append('g').selectAll('text').data(rows).join('text').attr('x', (r) => x(r.week) + x.bandwidth() / 2).attr('y', H - m.b + 28).attr('text-anchor', 'middle').attr('class', 'fx-sub').text((r) => (+r.start.slice(8, 10)) + (r.start.slice(5, 7) !== r.end.slice(5, 7) ? '/' + (+r.start.slice(5, 7)) : '') + '–' + (+r.end.slice(8, 10)) + '/' + (+r.end.slice(5, 7)));
    svg.append('g').attr('class', 'fx-axis').attr('transform', `translate(${W - m.r},0)`).call(d3.axisRight(y2).ticks(4).tickFormat((v) => nf0.format(v * 100) + '%')).call((g) => g.select('.domain').remove());
    const col = svg.append('g').selectAll('g').data(rows).join('g').attr('opacity', (r) => (r.partial ? 0.55 : 1));
    for (const k of X.FINK) {
      col.append('rect').attr('x', (r) => x(r.week)).attr('width', x.bandwidth()).style('fill', FC[k])
        .attr('y', (r) => y(stackY(r, X.FINK, 'f_', k)))
        .attr('height', (r) => y(0) - y(r['f_' + k]));
    }
    col.append('rect').attr('x', (r) => x(r.week)).attr('width', x.bandwidth()).attr('y', m.t).attr('height', H - m.b - m.t).style('fill', 'transparent');
    col.append('text').attr('class', 'fx-val').attr('x', (r) => x(r.week) + x.bandwidth() / 2).attr('y', (r) => y(r.fin) - 4).attr('text-anchor', 'middle').text((r) => (x.bandwidth() > 30 ? F.ax(r.fin) : ''));
    svg.append('path').datum(rows).attr('class', 'fx-line-pct').attr('d', d3.line().x((r) => x(r.week) + x.bandwidth() / 2).y((r) => y2(r.fin_pct || 0)));
    svg.append('g').selectAll('circle').data(rows).join('circle').attr('class', 'fx-dot-pct').attr('r', 3).attr('cx', (r) => x(r.week) + x.bandwidth() / 2).attr('cy', (r) => y2(r.fin_pct || 0));
    el.replaceChildren(svg.node());
    const tip = tipFor(el);
    col.on('mousemove', (ev, r) => tip.show(ev, [[r.week + ' · ' + X.dlabel(r.start) + ' – ' + X.dlabel(r.end) + (r.partial ? ' (belum penuh)' : '')], ...X.FIN.map(([k, l]) => [l, F.rp(r['f_' + k]), FC[k]]), ['Total financing', F.rp(r.fin)], ['Sales', F.rp(r.sales)], ['FIN%', F.pct(r.fin_pct)], ['Financing / hari', F.rp(r.fin_day)]])).on('mouseleave', () => tip.hide());
  });

  dash.draw('donut', (el) => {
    const src = el.dataset.source; const d = dash.data(src);
    setLoading(el, d.status);
    if (d.status !== 'ok' || !d.data.length) { empty(el, statusMsg(d.status)); return; }
    const isFin = src === 'byfin';
    const rows = d.data.filter((r) => r.key !== 'total' && r.key !== 'ret' && r.mtd > 0).sort((a, b) => b.mtd - a.mtd);
    const tot = d3.sum(rows, (r) => r.mtd);
    if (!tot) { empty(el, 'Belum ada transaksi di periode ini.'); return; }
    const C = isFin ? FC : PC;
    const S = 150, R = S / 2;
    const svg = d3.create('svg').attr('viewBox', `0 0 ${S} ${S}`).attr('role', 'img').attr('aria-label', isFin ? 'Porsi financing per financier MTD' : 'Porsi sales per payment method MTD');
    const arcs = d3.pie().value((r) => r.mtd).sort(null)(rows);
    const g = svg.append('g').attr('transform', `translate(${R},${R})`);
    const paths = g.selectAll('path').data(arcs).join('path').attr('d', d3.arc().innerRadius(R * 0.6).outerRadius(R - 2).padAngle(0.012)).style('fill', (a) => C[a.data.key]);
    g.append('text').attr('text-anchor', 'middle').attr('dy', '-0.1em').attr('class', 'fx-dn-big').text(F.rp(tot).replace('Rp ', ''));
    g.append('text').attr('text-anchor', 'middle').attr('dy', '1.3em').attr('class', 'fx-dn-cap').text(isFin ? 'financing MTD' : 'sales MTD');
    const ul = document.createElement('ul'); ul.className = 'fx-leg';
    for (const r of rows) {
      const li = document.createElement('li'); const i = document.createElement('i'); i.style.background = C[r.key];
      const s = document.createElement('span'); s.textContent = r.label; const b = document.createElement('b'); b.textContent = F.jt(r.mtd);
      const sm = document.createElement('small'); sm.textContent = F.pct0(r.share);
      li.append(i, s, b, sm); ul.appendChild(li);
    }
    const wrap = document.createElement('div'); wrap.className = 'fx-donut-svg'; wrap.appendChild(svg.node());
    el.replaceChildren(wrap, ul);
    const tip = tipFor(el);
    paths.on('mousemove', (ev, a) => tip.show(ev, [[a.data.label], ['MTD', F.rp(a.data.mtd)], ['Porsi', F.pct(a.data.share)], ['Transaksi', F.int(a.data.trx)], ['Bulan lalu (periode sama)', F.rp(a.data.lm)], ['MoM', F.spct(a.data.mom)]])).on('mouseleave', () => tip.hide());
  });

  dash.draw('pmday', (el) => {
    const d = dash.data('byday');
    setLoading(el, d.status);
    if (d.status !== 'ok' || !d.data.length) { empty(el, statusMsg(d.status)); return; }
    const rows = d.data.filter((r) => r.sales > 0);
    const PK = X.PM.map((p) => p[0]);
    const W = Math.max(280, el.clientWidth), H = 240, m = { t: 8, r: 8, b: 26, l: 38 };
    const x = d3.scaleBand().domain(rows.map((r) => r.date)).range([m.l, W - m.r]).padding(0.12);
    const y = d3.scaleLinear().domain([0, 1]).range([H - m.b, m.t]);
    const svg = d3.create('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Komposisi payment method per hari (persen dari sales)');
    svg.append('g').attr('class', 'fx-grid').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r)).tickFormat((v) => nf0.format(v * 100) + '%')).call((g) => g.select('.domain').remove());
    const step = Math.ceil(rows.length / Math.max(4, Math.floor((W - m.l - m.r) / 34)));
    svg.append('g').attr('class', 'fx-axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(rows.map((r) => r.date).filter((_, i) => i % step === 0)).tickFormat((s) => +s.slice(8, 10)).tickSizeOuter(0));
    const col = svg.append('g').selectAll('g').data(rows).join('g').attr('class', (r) => 'fx-col' + (r.is_cut ? ' cut' : ''));
    for (const k of PK) {
      col.append('rect').attr('x', (r) => x(r.date)).attr('width', x.bandwidth()).style('fill', PC[k])
        .attr('y', (r) => y(stackY(r, PK, 'p_', k) / r.sales))
        .attr('height', (r) => y(0) - y(r['p_' + k] / r.sales));
    }
    el.replaceChildren(svg.node());
    const tip = tipFor(el);
    col.on('mousemove', (ev, r) => tip.show(ev, [[r.label + ' · sales ' + F.rp(r.sales)], ...X.PM.filter(([k]) => r['p_' + k]).map(([k, l]) => [l, F.pct(r['p_' + k] / r.sales) + ' · ' + F.jtu(r['p_' + k]) + '', PC[k]])])).on('mouseleave', () => tip.hide());
  });

  const td = (txt, cls) => { const c = document.createElement('td'); c.textContent = txt; if (cls) c.className = cls; return c; };
  const toneCls = (v) => (!isNum(v) ? 'mute' : v > 0.0001 ? 'ok' : v < -0.0001 ? 'bad' : 'mute');
  const tableStatus = (tb, st, cols) => {
    if (st === 'ok') return false;
    const tr = document.createElement('tr'); const c = td(st === 'loading' ? 'Memuat…' : st === 'error' ? 'Data gagal dimuat.' : 'Belum ada data.', 'l mute'); c.colSpan = cols; tr.appendChild(c); tb.replaceChildren(tr); return true;
  };
  const pctBar = (v, color) => {
    const c = document.createElement('td'); const w = document.createElement('span'); w.className = 'fx-cb';
    const bar = document.createElement('span'); bar.className = 'bar'; const i = document.createElement('i'); i.style.width = Math.max(0, Math.min(1, v || 0)) * 100 + '%'; i.style.background = color; bar.appendChild(i);
    const t = document.createElement('span'); t.textContent = F.pct0(v); w.append(bar, t); c.appendChild(w); return c;
  };
  const heat = (c, v, max, color) => { if (isNum(v) && v > 0 && max) c.style.background = `color-mix(in srgb, ${color} ${Math.round(8 + 42 * Math.min(1, v / max))}%, transparent)`; return c; };
  const srt = (data, tb, rev) => {
    const t = tb.closest && tb.closest('table'); const st = t && window.FSORT && window.FSORT[t.dataset.table];
    if (!st || !st.k) return rev ? data.slice().reverse() : data.slice();
    const pin = data.filter((r) => r.key === 'total' || r.key === 'ret');
    return sortRows(data.filter((r) => r.key !== 'total' && r.key !== 'ret'), st).concat(pin);
  };
  const goDate = (date) => { const P = dash.data('period').data[0]; dash.setParams({ cut: P && date === P.max ? null : date }); };

  dash.draw('daytable', (tb) => {
    const d = dash.data('byday');
    if (tableStatus(tb, d.status, 13)) return;
    const rows = srt(d.data, tb, true);
    const maxPct = d3.max(rows, (r) => r.fin_pct || 0);
    tb.replaceChildren(...rows.map((r) => {
      const tr = document.createElement('tr'); tr.dataset.key = r.date; if (r.is_cut) tr.className = 'cut';
      tr.append(td(r.label, 'l'), td(F.jt(r.sales)), heat(td(F.pct(r.fin_pct)), r.fin_pct, maxPct, '#f08c2e'), td(F.jt(r.fin), 'b'), td(F.int(r.fin_trx)), td(F.spct(r.vs_lm), toneCls(r.vs_lm)), td(F.int(r.nota)));
      for (const k of X.FINK) tr.appendChild(td(F.jt(r['f_' + k]), 'fk fk-' + k + (r['f_' + k] ? '' : ' zero')));
      tr.style.cursor = 'pointer';
      tr.onclick = () => goDate(r.date);
      return tr;
    }));
    const kk = dash.data('kpi');
    const k = kk.status === 'ok' ? kk.data[0] : null;
    if (k) {
      const tr = document.createElement('tr'); tr.className = 'tot';
      const sums = (f) => d3.sum(d.data, (r) => r[f]);
      tr.append(td('Total MTD', 'l'), td(F.jt(sums('sales'))), td(F.pct(k.fin_pct)), td(F.jt(sums('fin')), 'b'), td(F.int(sums('fin_trx'))), td(F.spct(k.mom_sales), toneCls(k.mom_sales)), td(F.int(sums('nota'))));
      for (const f of X.FINK) tr.appendChild(td(F.jt(sums('f_' + f))));
      tb.appendChild(tr);
    }
  });

  dash.draw('fintable', (tb) => {
    const d = dash.data('byfin');
    if (tableStatus(tb, d.status, 13)) return;
    tb.replaceChildren(...srt(d.data, tb, false).map((r) => {
      const tr = document.createElement('tr'); tr.dataset.key = r.key; if (r.key === 'total') tr.className = 'tot';
      const c0 = td('', 'l'); const dot = document.createElement('i'); dot.className = 'fx-dot'; dot.style.background = FC[r.key] || 'transparent'; c0.append(dot, document.createTextNode(r.label));
      tr.append(c0, td(F.jt(r.mtd), 'b'), td(F.int(r.trx)), td(F.pct(r.share)), td(F.pct(r.pct_sales)), td(F.jt1(r.ticket)), td(F.jt(r.lm)), td(F.spct(r.mom), toneCls(r.mom)), td(F.jt(r.w2)), td(F.jt(r.w1)), td(F.spct(r.wow), toneCls(r.wow)), td(F.jt(r.day)), td(F.int(r.day_trx)));
      return tr;
    }));
  });

  dash.draw('pmtable', (tb) => {
    const d = dash.data('bypm');
    if (tableStatus(tb, d.status, 10)) return;
    tb.replaceChildren(...srt(d.data, tb, false).map((r) => {
      const tr = document.createElement('tr'); tr.dataset.key = r.key; if (r.key === 'ret') tr.className = 'mutedrow'; if (r.key === 'fin') tr.className = 'hl';
      const c0 = td('', 'l'); const dot = document.createElement('i'); dot.className = 'fx-dot'; dot.style.background = PC[r.key] || 'transparent'; c0.append(dot, document.createTextNode(r.label));
      tr.append(c0, td(F.jt(r.mtd), 'b'), td(F.int(r.trx)), r.key === 'ret' ? td('—', 'mute') : pctBar(r.share, PC[r.key]), td(F.pct(r.share_lm)), td(F.pp(r.share_chg), toneCls(r.share_chg)), td(F.spct(r.mom), toneCls(r.mom)), td(F.spct(r.wow), toneCls(r.wow)), td(F.jt(r.day)), td(F.pct(r.day_share)));
      return tr;
    }));
  });

  dash.draw('wktable', (tb) => {
    const d = dash.data('byweek');
    if (tableStatus(tb, d.status, 14)) return;
    const rows = srt(d.data, tb, true);
    tb.replaceChildren(...rows.map((r, i) => {
      const prev = d.data[d.data.indexOf(r) - 1];
      const tr = document.createElement('tr'); tr.dataset.key = r.week;
      tr.append(td(r.week + (r.partial ? ' *' : ''), 'l'), td(X.dlabel(r.start) + ' – ' + X.dlabel(r.end), 'l mute'), td(F.int(r.days)), td(F.jt(r.sales)));
      for (const k of X.FINK) tr.appendChild(td(F.jt(r['f_' + k]), 'fk fk-' + k));
      const wow = prev ? X.chg(r.fin_day, prev.fin_day) : null;
      tr.append(td(F.jt(r.fin), 'b'), td(F.pct(r.fin_pct)), td(F.jt1(r.fin_day)), td(F.spct(wow), toneCls(wow)));
      return tr;
    }));
  });

  const FDEF = { day: { k: '', dir: -1 }, fin: { k: '', dir: -1 }, pm: { k: '', dir: -1 }, wk: { k: '', dir: -1 }, bu: { k: 'fin', dir: -1 }, site: { k: 'fin', dir: -1, q: '', tsh: '', group: false, tree: 'sitetable' }, tsh: { k: 'fin', dir: -1 }, siteweek: { k: 'w1_fin', dir: -1, q: '', tsh: '', group: false }, sitepm: { k: 'sales', dir: -1, q: '', tsh: '', group: false, tree: 'sitepm' }, hl: { tsh: '' } };
  window.FSORT = window.FSORT || {};
  for (const k in FDEF) window.FSORT[k] = Object.assign({}, FDEF[k], window.FSORT[k] || {});
  const NUMSKIP = { key: 1, site: 1, name: 1, tsh: 1, lob: 1, territory: 1, bu: 1 };
  const aggRows = (rows, extra) => {
    const o = Object.assign({ site: '', name: '', tsh: '', lob: '', territory: '', bu: '' }, extra);
    for (const r of rows) for (const k in r) { if (NUMSKIP[k]) continue; const v = r[k]; if (typeof v === 'number' && isFinite(v)) o[k] = (o[k] || 0) + v; }
    o.fin_pct = X.div(o.fin, o.sales); o.mom_fin = X.chg(o.fin, o.fin_lm); o.mom_sales = X.chg(o.sales, o.sales_lm);
    o.wow_fin = X.chg(o.w1_fin, o.w2_fin); o.wow_q = X.chg(o.w1_q, o.w2_q); o.day_pct = X.div(o.day_fin, o.day_sales); o.day_vs_lw = X.chg(o.day_sales, o.lw_sales);
    for (const k of X.FINK) { o['c_' + k] = X.div(o['f_' + k], o.fin); o['wow_' + k] = X.chg(o['w1_' + k], o['w2_' + k]); }
    for (const [k] of X.PM) o['s_' + k] = X.div(o['p_' + k], o.sales);
    return o;
  };
  const pickRows = (all, st) => all.filter((r) => qMatch(r, st.q) && (!st.tsh || r.tsh === st.tsh));
  // ===== pisah per territory =====
  // aktif hanya bila baris berisi lebih dari 1 territory (filter Territory = Semua); 1 territory -> tabel seperti biasa
  X.terrSplit = (rows) => {
    const G = d3.group(rows, (r) => r.territory || '—');
    return G.size > 1 ? [...G].sort((a, b) => String(a[0]).localeCompare(String(b[0]))) : null;
  };
  // baris total territory: diberi nama territory saja, tampil beda dari baris TSH/store (lihat CSS tr.terrtot)
  X.terrSub = (tr) => { tr.className = 'sub terrtot'; delete tr.dataset.key; return tr; };
  // daftar store tanpa kelompok TSH: tetap dipisah per territory (header + baris + subtotal)
  X.terrFlat = (out, rows, st, row, agg, sort, cols) => {
    const parts = X.terrSplit(rows);
    if (!parts) { for (const r of sort(rows, st)) out.push(row(r, false)); return; }
    for (const [terr, g] of parts) {
      for (const r of sort(g, st)) out.push(row(r, false));
      out.push(X.terrSub(row(agg(g, { name: terr }), true)));
    }
  };
  // tabel per store: default baris per TSH (total), klik baris TSH untuk buka / tutup daftar store-nya
  X.tshTree = function (tb, o) {
    const st = o.st; if (!st.open) st.open = new Set();
    const G = d3.group(o.rows, (r) => r.tsh);
    const auto = !!(st.q || st.tsh || st.status);
    const out = [];
    const parts = X.terrSplit(o.rows) || [[null, o.rows]];
    for (const [terr, rowsT] of parts) {
      const GT = d3.group(rowsT, (r) => r.tsh);
      const list = o.sort([...GT].map(([t, g]) => o.agg(g, { tsh: t, name: 'TSH ' + t })), st);
      for (const a of list) {
        const g = GT.get(a.tsh), open = auto || st.open.has(a.tsh);
        const tr = o.row(a, true); tr.classList.add('tshrow'); if (open) tr.classList.add('open');
        const car = document.createElement('span'); car.className = 'fx-car'; car.textContent = open ? '▾' : '▸';
        const s = document.createElement('span'); s.className = 'fx-store'; s.textContent = 'TSH ' + a.tsh;
        const tg = document.createElement('span'); tg.className = 'fx-tag'; tg.textContent = g.length + ' store · ' + (auto ? 'sesuai filter' : open ? 'klik untuk tutup' : 'klik untuk lihat store');
        tr.firstChild.replaceChildren(car, s, tg);
        tr.onclick = () => { if (st.open.has(a.tsh)) st.open.delete(a.tsh); else st.open.add(a.tsh); dash.draw(o.draw); dash.draw(o.expand || 'tshexpand'); };
        out.push(tr);
        if (open) for (const r of o.sort(g, st)) { const sr = o.row(r, false); sr.classList.add('storerow'); out.push(sr); }
      }
      if (terr !== null) out.push(X.terrSub(o.row(o.agg(rowsT, { tsh: '', name: terr }), true)));
    }
    if (o.rows.length) { const t = o.row(o.agg(o.rows, { name: 'Grand total (' + (parts.length > 1 ? parts.length + ' territory · ' : '') + G.size + ' TSH · ' + o.rows.length + ' store)' }), true); t.className = 'tot'; out.push(t); }
    else { const tr = document.createElement('tr'); const c = td('Tidak ada store yang cocok dengan filter.', 'l mute'); c.colSpan = o.cols || 20; tr.appendChild(c); out.push(tr); }
    tb.replaceChildren(...out);
  };
  dash.draw('tshexpand', (btn) => {
    const name = btn.dataset.table, st = window.FSORT[name]; if (!st) return;
    const d = dash.data(btn.dataset.source);
    const all = d.status === 'ok' ? [...new Set(d.data.map((r) => r.tsh))] : [];
    const isOpen = !!(st.open && all.length && all.every((t) => st.open.has(t)));
    btn.textContent = isOpen ? '▴ Tutup semua TSH' : '▾ Buka semua TSH';
    btn.disabled = !!st.group;
    btn.onclick = () => { st.open = isOpen ? new Set() : new Set(all); ((window.FREDRAW && window.FREDRAW[name]) || []).forEach((n) => dash.draw(n)); dash.draw('tshexpand'); };
  });
  const buildBody = (tb, rows, st, rowFn, cols) => {
    if (!st.group && st.tree) { X.tshTree(tb, { st, rows, row: rowFn, agg: aggRows, sort: sortRows, draw: st.tree, cols }); return; }
    const out = [];
    X.terrFlat(out, rows, st, rowFn, aggRows, sortRows, cols);
    if (rows.length) { const t = rowFn(aggRows(rows, { name: 'Grand total (' + rows.length + ' store)' }), true); t.className = 'tot'; out.push(t); }
    tb.replaceChildren(...out);
  };
  const REDRAW = { site: ['sitetable', 'sitecount', 'tshexpand'], siteweek: ['siteweek', 'swexpand'], sitepm: ['sitepm', 'tshexpand'], hl: ['hl'] };
  window.FREDRAW = REDRAW;
  dash.draw('tshpick', (sel) => {
    const d = dash.data('bysite'); const name = sel.dataset.table; const st = window.FSORT[name];
    const vals = d.status === 'ok' ? [...new Set(d.data.map((r) => r.tsh))].sort((a, b) => a.localeCompare(b)) : [];
    if (st.tsh && !vals.includes(st.tsh)) vals.unshift(st.tsh);
    sel.replaceChildren(new Option('Semua TSH', ''), ...vals.map((v) => new Option(v, v)));
    sel.value = st.tsh;
    sel.onchange = () => { st.tsh = sel.value; REDRAW[name].forEach((n) => dash.draw(n)); };
  });
  const sortRows = (rows, st) => rows.slice().sort((a, b) => {
    const va = a[st.k], vb = b[st.k];
    if (typeof va === 'string' || typeof vb === 'string') return String(va || '').localeCompare(String(vb || '')) * st.dir;
    return ((isNum(va) ? va : -Infinity) - (isNum(vb) ? vb : -Infinity)) * st.dir || 0;
  });
  const qMatch = (r, q) => !q || (r.name + ' ' + r.site + ' ' + r.tsh).toLowerCase().includes(q.toLowerCase());
  const nameCell = (r, sub) => { const c = td('', 'l'); const s = document.createElement('span'); s.className = 'fx-store'; s.textContent = r.name || r.tsh; c.appendChild(s); if (sub) { const t = document.createElement('span'); t.className = 'fx-tag'; t.textContent = sub; c.appendChild(t); } return c; };

  dash.draw('sitetable', (tb) => {
    const d = dash.data('bysite');
    if (tableStatus(tb, d.status, 21)) return;
    const st = window.FSORT.site;
    const rows = pickRows(d.data, st);
    const maxPct = d3.max(rows, (r) => r.fin_pct || 0);
    buildBody(tb, rows, st, (r, isT) => {
      const tr = document.createElement('tr'); if (!isT) tr.dataset.key = r.site;
      tr.append(nameCell(r, isT ? null : r.site + ' · ' + r.tsh));
      for (const k of X.FINK) tr.appendChild(td(F.jt(r['f_' + k]), 'fk fk-' + k + (r['f_' + k] ? '' : ' zero')));
      tr.append(td(F.jt(r.fin), 'b'), td(F.int(r.fin_trx)), isT ? td(F.pct0(r.fin_pct), 'b') : heat(td(F.pct0(r.fin_pct), 'b'), r.fin_pct, maxPct, '#f08c2e'), td(F.jt(r.sales)));
      for (const k of X.FINK.slice(0, 5)) tr.appendChild(isT ? td(F.pct0(r['c_' + k])) : heat(td(F.pct0(r['c_' + k])), r['c_' + k], 1, FC[k]));
      tr.append(td(F.jt(r.fin_lm)), td(F.spct(r.mom_fin), toneCls(r.mom_fin)), td(F.jt(r.fin_lmfull)), td(F.jt(r.day_fin)));
      return tr;
    }, 20);
  });
  dash.draw('sitecount', (el) => {
    const d = dash.data('bysite');
    if (d.status !== 'ok') { el.textContent = ''; return; }
    const n = pickRows(d.data, window.FSORT.site).length;
    el.textContent = n + ' dari ' + d.data.length + ' store';
  });

  dash.draw('siteweek', (tb) => {
    const d = dash.data('bysite');
    if (tableStatus(tb, d.status, 25)) return;
    const st = window.FSORT.siteweek;
    const rows = pickRows(d.data, st);
    const cell = (v) => td(F.jt(v), v ? '' : 'zero');
    const pc = (v) => td(F.pct0(v), toneCls(v));
    const rowFn = (r, isT) => {
      const tr = document.createElement('tr'); if (!isT) tr.dataset.key = r.site;
      tr.appendChild(nameCell(r, isT ? null : r.site + ' · ' + r.tsh));
      for (const k of X.FINK) { const a = cell(r['w2_' + k]), b = cell(r['w1_' + k]), c = pc(r['wow_' + k]); [a, b, c].forEach((x) => x.classList.add('fk', 'fk-' + k)); tr.append(a, b, c); }
      tr.append(td(F.jt(r.w2_fin), 'b'), td(F.jt(r.w1_fin), 'b'), pc(r.wow_fin), td(F.int(r.w2_q)), td(F.int(r.w1_q)), pc(r.wow_q));
      return tr;
    };
    // mode "tsh" (default): baris per TSH, klik untuk buka store-nya; st.group = true -> daftar semua store tanpa kelompok
    if (st.group) { buildBody(tb, rows, Object.assign({}, st, { group: false }), rowFn, 25); return; }
    X.tshTree(tb, { st, rows, row: rowFn, agg: aggRows, sort: sortRows, draw: 'siteweek', expand: 'swexpand', cols: 25 });
  });
  dash.draw('swexpand', (btn) => {
    const d = dash.data('bysite'); const st = window.FSORT.siteweek;
    const all = d.status === 'ok' ? [...new Set(d.data.map((r) => r.tsh))] : [];
    const isOpen = !!(st.open && all.length && all.every((t) => st.open.has(t)));
    btn.textContent = isOpen ? '▴ Tutup semua TSH' : '▾ Buka semua TSH';
    btn.disabled = !!st.group;
    btn.onclick = () => { st.open = isOpen ? new Set() : new Set(all); dash.draw('siteweek'); dash.draw('swexpand'); };
  });

  dash.draw('sitepm', (tb) => {
    const d = dash.data('bysite');
    if (tableStatus(tb, d.status, 13)) return;
    const st = window.FSORT.sitepm;
    const rows = pickRows(d.data, st);
    buildBody(tb, rows, st, (r, isT) => {
      const tr = document.createElement('tr'); if (!isT) tr.dataset.key = r.site;
      tr.append(nameCell(r, isT ? null : r.site + ' · ' + r.tsh), td(F.jt(r.sales), 'b'));
      for (const [k] of X.PM) {
        if (k === 'ti') { tr.appendChild(td(r.nq_ti ? F.int(r.nq_ti) : '–', r.nq_ti ? 'b' : 'mute')); continue; }
        tr.appendChild(isT ? td(F.pct0(r['s_' + k])) : heat(td(F.pct0(r['s_' + k])), r['s_' + k], 0.6, PC[k]));
      }
      tr.appendChild(td(F.int(r.nota)));
      return tr;
    }, 13);
  });

  dash.draw('loader', (el) => {
    const ids = ['sites', 'trx', 'period', 'base', 'kpi', 'byday', 'bysite'];
    const st = ids.map((id) => dash.data(id).status);
    const done = st.filter((s) => s !== 'loading').length;
    if (!el._fx) {
      const w = document.createElement('div'); w.className = 'fx-ld';
      const lg = document.createElement('div'); lg.className = 'lg'; const img = document.createElement('img'); img.src = 'assets/bbf85687f2354241c7f9eb03af52c804.svg'; img.alt = 'Financing Region 4'; lg.appendChild(img);
      const b = document.createElement('b'); b.textContent = 'SALES & FINANCING REVIEW';
      const sp = document.createElement('div'); sp.className = 'sp';
      const pb = document.createElement('div'); pb.className = 'pb'; const bar = document.createElement('i'); pb.appendChild(bar);
      const sm = document.createElement('small');
      w.append(lg, b, sp, pb, sm); el.replaceChildren(w); el._fx = { bar, sm };
    }
    el._fx.bar.style.width = Math.round(8 + 92 * done / ids.length) + '%';
    el._fx.sm.textContent = done < ids.length ? (st[1] === 'loading' ? 'Memuat data penjualan…' : 'Menghitung financing & payment method…') : 'Siap!';
    if (done === ids.length) setTimeout(() => el.classList.add('gone'), 350); else el.classList.remove('gone');
  });
  const BUC = { Erafone: '#e0202f', iBox: '#79b8ff', Samsung: '#1f5fd1', Xiaomi: '#f08c2e', Huawei: '#c8102e', Honor: '#1f9d6b' };
  dash.draw('bucards', (el) => {
    const d = dash.data('bybu');
    setLoading(el, d.status);
    if (d.status !== 'ok' || !d.data.length) { empty(el, statusMsg(d.status)); return; }
    const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
    el.replaceChildren(...d.data.slice().sort((a, b) => b.sales - a.sales).map((r) => {
      const c = mk('div', 'fx-card fx-bu'); c.style.setProperty('--c', BUC[r.bu] || '#64748b'); c.dataset.key = r.bu;
      const h = mk('div', 'fx-bu-h'); h.append(mk('b', '', r.bu), mk('span', 'fx-chip', F.pct(r.fin_pct) + ' FIN'));
      const big = mk('div', 'fx-bu-v', F.rp(r.sales)); const cap = mk('div', 'fx-bu-cap', 'Sales MTD · ' + F.pct0(r.contr_sales) + ' dari total');
      const bar = mk('div', 'fx-bu-bar');
      for (const [k, l] of X.FIN) { const v = r['c_' + k]; if (!v) continue; const i = mk('i'); i.style.width = v * 100 + '%'; i.style.background = FC[k]; i.title = l + ' ' + F.pct0(v); bar.appendChild(i); }
      const g = mk('div', 'fx-bu-g');
      const cell = (lab, val, cls) => { const x = mk('div'); x.append(mk('span', '', lab), mk('b', cls || '', val)); return x; };
      g.append(cell('Financing', F.rp(r.fin)), cell('Qty fin', F.int(r.fin_trx)), cell('Sales MoM', F.spct(r.mom_sales), toneCls(r.mom_sales)), cell('Fin MoM', F.spct(r.mom_fin), toneCls(r.mom_fin)), cell('Fin WoW', F.spct(r.wow_fin), toneCls(r.wow_fin)), cell('Store aktif', F.int(r.active) + '/' + F.int(r.n_sites)));
      const top = X.FIN.filter(([k]) => r['f_' + k]).sort((a, b) => r['f_' + b[0]] - r['f_' + a[0]])[0];
      const ft = mk('div', 'fx-bu-cap', top ? 'Financier terbesar: ' + top[1] + ' (' + F.pct0(r['c_' + top[0]]) + ')' : 'Belum ada financing');
      c.append(h, big, cap, bar, g, ft); return c;
    }));
  });
  dash.draw('butable', (tb) => {
    const d = dash.data('bybu');
    if (tableStatus(tb, d.status, 26)) return;
    const st = window.FSORT.bu;
    const rows = sortRows(d.data, st);
    const maxPct = d3.max(rows, (r) => r.fin_pct || 0);
    const out = rows.map((r) => {
      const tr = document.createElement('tr'); tr.dataset.key = r.bu;
      const c0 = td('', 'l'); const dot = document.createElement('i'); dot.className = 'fx-dot'; dot.style.background = BUC[r.bu] || '#64748b'; const s = document.createElement('b'); s.textContent = r.bu; c0.append(dot, s);
      tr.append(c0, td(F.int(r.active) + '/' + F.int(r.n_sites)));
      for (const k of X.FINK) tr.appendChild(td(F.jt(r['f_' + k]), 'fk fk-' + k + (r['f_' + k] ? '' : ' zero')));
      tr.append(td(F.jt(r.fin), 'b'), heat(td(F.pct(r.fin_pct), 'b'), r.fin_pct, maxPct, '#f08c2e'), td(F.jt(r.sales)), pctBar(r.contr_sales, '#79b8ff'), td(F.spct(r.mom_sales), toneCls(r.mom_sales)), td(F.spct(r.mom_fin), toneCls(r.mom_fin)), td(F.spct(r.wow_fin), toneCls(r.wow_fin)));
      for (const [k] of X.PM) tr.appendChild(heat(td(F.pct0(r['s_' + k])), r['s_' + k], 0.6, PC[k]));
      return tr;
    });
    if (rows.length) {
      const o = aggRows(rows, { name: 'Total' }); const tr = document.createElement('tr'); tr.className = 'tot';
      tr.append(td('Total', 'l'), td(F.int(o.active) + '/' + F.int(o.n_sites)));
      for (const k of X.FINK) tr.appendChild(td(F.jt(o['f_' + k]), 'fk fk-' + k));
      tr.append(td(F.jt(o.fin)), td(F.pct(o.fin_pct)), td(F.jt(o.sales)), td('100%'), td(F.spct(o.mom_sales), toneCls(o.mom_sales)), td(F.spct(o.mom_fin), toneCls(o.mom_fin)), td(F.spct(o.wow_fin), toneCls(o.wow_fin)));
      for (const [k] of X.PM) tr.appendChild(td(F.pct0(o['s_' + k])));
      out.push(tr);
    }
    tb.replaceChildren(...out);
  });

  dash.draw('tshtable', (tb) => {
    const d = dash.data('bytsh');
    if (tableStatus(tb, d.status, 18)) return;
    const st = window.FSORT.tsh;
    const rows = sortRows(d.data, st);
    const maxPct = d3.max(rows, (r) => r.fin_pct || 0);
    const rowFn = (r, isT) => {
      const tr = document.createElement('tr'); if (!isT) tr.dataset.key = r.tsh;
      tr.append(nameCell(r, isT ? null : r.lob + ' · ' + r.territory), td(F.int(r.active) + '/' + F.int(r.n_sites)), td(F.int(r.nofin), r.nofin ? 'bad' : 'mute'));
      for (const k of X.FINK) tr.appendChild(td(F.jt(r['f_' + k]), 'fk fk-' + k + (r['f_' + k] ? '' : ' zero')));
      tr.append(td(F.jt(r.fin), 'b'), isT ? td(F.pct(r.fin_pct), 'b') : heat(td(F.pct(r.fin_pct), 'b'), r.fin_pct, maxPct, '#f08c2e'), td(F.jt(r.sales)), isT ? td(F.pct0(r.contr_fin)) : pctBar(r.contr_fin, '#79b8ff'), td(F.spct(r.mom_fin), toneCls(r.mom_fin)), td(F.spct(r.mom_sales), toneCls(r.mom_sales)), td(F.spct(r.wow_fin), toneCls(r.wow_fin)), td(F.jt(r.day_fin)), td(F.pct(r.day_pct)));
      return tr;
    };
    // filter Territory = Semua: kelompok per territory + subtotal + grand total; 1 territory: seperti biasa (tanpa total)
    const parts = X.terrSplit(rows);
    if (!parts) { tb.replaceChildren(...rows.map((r) => rowFn(r, false))); return; }
    const out = [];
    for (const [terr, g] of parts) {
      for (const r of g) out.push(rowFn(r, false));
      out.push(X.terrSub(rowFn(aggRows(g, { name: terr }), true)));
    }
    const t = rowFn(aggRows(rows, { name: 'Grand total (' + parts.length + ' territory · ' + rows.length + ' TSH)' }), true); t.className = 'tot'; out.push(t);
    tb.replaceChildren(...out);
  });

  dash.draw('hl', (ol) => {
    const d = dash.data('bysite');
    if (d.status !== 'ok') { ol.replaceChildren(); return; }
    const kind = ol.dataset.kind; const ht = window.FSORT.hl.tsh; let rows = d.data.filter((r) => !ht || r.tsh === ht), val = () => '';
    if (kind === 'topfin') { rows = rows.filter((r) => r.fin > 0).sort((a, b) => b.fin - a.fin); val = (r) => F.jtu(r.fin) + ' · ' + F.pct0(r.fin_pct); }
    if (kind === 'growth') { rows = rows.filter((r) => isNum(r.mom_fin) && r.fin_lm >= 20e6).sort((a, b) => b.mom_fin - a.mom_fin); val = (r) => F.spct(r.mom_fin); }
    if (kind === 'drop') { rows = rows.filter((r) => isNum(r.mom_fin) && r.fin_lm >= 20e6).sort((a, b) => a.mom_fin - b.mom_fin); val = (r) => F.spct(r.mom_fin); }
    if (kind === 'nofin') { rows = rows.filter((r) => r.sales > 0 && !r.fin).sort((a, b) => b.sales - a.sales); val = (r) => 'sales ' + F.jtu(r.sales) + ''; }
    if (kind === 'lowpct') { rows = rows.filter((r) => r.sales >= 300e6).sort((a, b) => (a.fin_pct || 0) - (b.fin_pct || 0)); val = (r) => F.pct(r.fin_pct) + ' dari ' + F.jtu(r.sales) + ''; }
    if (kind === 'daydrop') { rows = rows.filter((r) => r.lw_sales >= 10e6 && isNum(r.day_vs_lw)).sort((a, b) => a.day_vs_lw - b.day_vs_lw); val = (r) => F.spct(r.day_vs_lw); }
    rows = rows.slice(0, kind === 'nofin' ? 30 : 10);
    if (!rows.length) { const li = document.createElement('li'); li.className = 'mute'; li.textContent = 'Tidak ada store di kategori ini.'; ol.replaceChildren(li); return; }
    ol.replaceChildren(...rows.map((r, i) => {
      const li = document.createElement('li'); li.dataset.key = r.site;
      const n = document.createElement('span'); n.className = 'n'; n.textContent = i + 1;
      const s = document.createElement('span'); s.className = 's'; s.textContent = r.name + ' · ' + r.tsh;
      const v = document.createElement('span'); v.className = 'v'; v.textContent = val(r);
      const sv = kind === 'daydrop' ? r.day_vs_lw : (kind === 'growth' || kind === 'drop') ? r.mom_fin : null;
      if (isNum(sv)) v.classList.add(sv > 0 ? 'ok' : sv < 0 ? 'bad' : 'mute');
      li.append(n, s, v); return li;
    }));
  });

  dash.draw('insights', (ul) => {
    const k = dash.data('kpi'), f = dash.data('byfin'), t = dash.data('bytsh'), pm = dash.data('bypm'), p = dash.data('period');
    if ([k, f, t, pm, p].some((x) => x.status !== 'ok') || !k.data.length || !p.data.length) { ul.replaceChildren(); return; }
    const K = k.data[0], P = p.data[0];
    const items = [];
    const fins = f.data.filter((r) => r.key !== 'total' && r.mtd > 0);
    const big = fins.slice().sort((a, b) => b.mtd - a.mtd)[0];
    if (big) items.push(['#d7263d', `${big.label} penyumbang financing terbesar: ${F.rp(big.mtd)} (${F.pct0(big.share)} dari total financing MTD).`]);
    if (P.lmOk) {
      const gr = fins.filter((r) => isNum(r.mom)).sort((a, b) => b.mom - a.mom);
      if (gr.length) items.push(['#1f9d6b', `Pertumbuhan terbaik vs ${P.pm_label} (periode sama): ${gr[0].label} ${F.spct(gr[0].mom)}; terlemah ${gr[gr.length - 1].label} ${F.spct(gr[gr.length - 1].mom)}.`]);
      items.push(['#3b6fe0', `FIN% MTD ${F.pct(K.fin_pct)} vs ${F.pct(K.fin_pct_lm)} bulan lalu (${F.pp(K.fin_pct_chg)}). Proyeksi sales akhir bulan ${F.rp(K.proj_sales)} (${F.spct(K.proj_vs_lm)} vs ${P.pm_label} penuh).`]);
    }
    const ts = t.data.filter((r) => r.sales > 50e6);
    if (ts.length > 1) {
      const hi = ts.slice().sort((a, b) => b.fin_pct - a.fin_pct)[0], lo = ts.slice().sort((a, b) => a.fin_pct - b.fin_pct)[0];
      items.push(['#f08c2e', `FIN% tertinggi di TSH ${hi.tsh} (${F.pct(hi.fin_pct)}), terendah ${lo.tsh} (${F.pct(lo.fin_pct)}).`]);
    }
    if (K.stores_nofin) items.push(['#e0457b', `${K.stores_nofin} dari ${K.stores_active} store aktif belum ada transaksi financing bulan ini — lihat daftar di Sorotan.`]);
    const top = pm.data.filter((r) => r.key !== 'ret').sort((a, b) => b.mtd - a.mtd)[0];
    if (top) items.push(['#14b8a6', `Payment method terbesar: ${top.label} (${F.pct0(top.share)} dari sales MTD).`]);
    items.push(['#7c4ddb', `Tanggal review ${P.cut_label}: sales ${F.rp(K.day_sales)} (${F.spct(K.day_vs_lw)} vs ${P.lw_label}), financing ${F.rp(K.day_fin)} (FIN% ${F.pct(K.day_pct)}).`]);
    ul.replaceChildren(...items.map(([c, txt], i) => { const li = document.createElement('li'); const b = document.createElement('span'); b.className = 'd'; b.style.background = c; b.textContent = i + 1; const s = document.createElement('span'); s.textContent = txt; li.append(b, s); return li; }));
  });
})();
